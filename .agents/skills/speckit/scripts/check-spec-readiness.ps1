#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Validates that the active Spec-Kit feature specification (spec.md) and its
    requirements checklist (checklists/requirements.md) are complete, free of
    unresolved clarifications, and marked "**Status**: Ready" before /speckit-plan.

.PARAMETER FeatureDir
    Optional explicit path to the feature directory (e.g. specs/007-persist-recent-chats).
    When omitted, resolves via .specify/scripts/powershell/common.ps1 (SPECIFY_FEATURE_DIRECTORY
    or .specify/feature.json).

.PARAMETER Promote
    When all readiness checks pass, automatically updates "**Status**: Draft" (or any
    pre-ready status) in spec.md to "**Status**: Ready".

.PARAMETER Json
    Emits a single compressed JSON object to stdout for programmatic consumption.
#>
[CmdletBinding()]
param(
    [string]$FeatureDir,
    [switch]$Promote,
    [switch]$Json
)

$ErrorActionPreference = 'Stop'

function Find-RepoRoot {
    param([string]$StartDir = (Get-Location).Path)
    $resolved = Resolve-Path -LiteralPath $StartDir -ErrorAction SilentlyContinue
    $current = if ($resolved) { $resolved.Path } else { $null }
    while ($current) {
        if (Test-Path -LiteralPath (Join-Path $current '.specify') -PathType Container) {
            return $current
        }
        $parent = Split-Path $current -Parent
        if ([string]::IsNullOrEmpty($parent) -or $parent -eq $current) {
            break
        }
        $current = $parent
    }
    return $null
}

$repoRoot = if ($env:SPECIFY_INIT_DIR) {
    (Resolve-Path -LiteralPath $env:SPECIFY_INIT_DIR).Path
} else {
    Find-RepoRoot
}

if (-not $repoRoot) {
    $msg = 'Could not locate .specify/ directory from current working directory.'
    if ($Json) {
        [PSCustomObject]@{ ready = $false; blockingReasons = @($msg) } | ConvertTo-Json -Compress
    } else {
        [Console]::Error.WriteLine("ERROR: $msg")
    }
    exit 1
}

if (-not $FeatureDir) {
    $commonScript = Join-Path $repoRoot '.specify/scripts/powershell/common.ps1'
    if (-not (Test-Path -LiteralPath $commonScript -PathType Leaf)) {
        $msg = "Missing Spec-Kit common helper at $commonScript"
        if ($Json) {
            [PSCustomObject]@{ ready = $false; blockingReasons = @($msg) } | ConvertTo-Json -Compress
        } else {
            [Console]::Error.WriteLine("ERROR: $msg")
        }
        exit 1
    }
    . $commonScript
    $paths = Get-FeaturePathsEnv -NoPersist -ReturnNullOnError
    if (-not $paths -or -not $paths.FEATURE_DIR) {
        $msg = 'Active feature directory could not be resolved. Run /speckit-specify first.'
        if ($Json) {
            [PSCustomObject]@{ ready = $false; blockingReasons = @($msg) } | ConvertTo-Json -Compress
        } else {
            [Console]::Error.WriteLine("ERROR: $msg")
        }
        exit 1
    }
    $FeatureDir = $paths.FEATURE_DIR
} elseif (-not [System.IO.Path]::IsPathRooted($FeatureDir)) {
    $FeatureDir = Join-Path $repoRoot $FeatureDir
}

$specFile = Join-Path $FeatureDir 'spec.md'
$checklistsDir = Join-Path $FeatureDir 'checklists'
$checklistFile = Join-Path $checklistsDir 'requirements.md'

$blockingReasons = New-Object System.Collections.Generic.List[string]
$missingSections = New-Object System.Collections.Generic.List[string]
$uncheckedItems = New-Object System.Collections.Generic.List[string]
$clarificationMarkers = New-Object System.Collections.Generic.List[string]

$statusValue = ''
$promoted = $false
$checklistTotal = 0
$checklistChecked = 0
$checklistUnchecked = 0

if (-not (Test-Path -LiteralPath $specFile -PathType Leaf)) {
    $blockingReasons.Add("Specification file not found: $specFile")
} else {
    $rawSpec = [System.IO.File]::ReadAllText($specFile, [System.Text.Encoding]::UTF8)
    if ([string]::IsNullOrWhiteSpace($rawSpec)) {
        $blockingReasons.Add("Specification file is empty: $specFile")
    } else {
        # Strip fenced code blocks before scanning headings, placeholders, and markers
        $lines = $rawSpec -split "\r?\n"
        $inFence = $false
        $unFencedBuilder = New-Object System.Text.StringBuilder
        foreach ($line in $lines) {
            if ($line -match '^\s*(```|~~~)') {
                $inFence = -not $inFence
                continue
            }
            if (-not $inFence) {
                [void]$unFencedBuilder.AppendLine($line)
            }
        }
        $scanText = $unFencedBuilder.ToString()

        # 1. Extract **Status**: <value>
        $statusMatch = [regex]::Match($scanText, '(?m)^\*\*Status\*\*:\s*(.+?)\s*$')
        if ($statusMatch.Success) {
            $statusValue = $statusMatch.Groups[1].Value.Trim()
        } else {
            $blockingReasons.Add('Missing "**Status**: <Status>" metadata line in spec.md.')
        }

        # 2. Check for lingering [NEEDS CLARIFICATION...] markers (ignoring inline backticked mentions)
        $scanTextNoInlineClarify = [regex]::Replace(
            $scanText,
            '`[^`\r\n]*\[NEEDS CLARIFICATION[^\]]*\][^`\r\n]*`',
            '',
            [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
        )
        $ncMatches = [regex]::Matches($scanTextNoInlineClarify, '\[NEEDS CLARIFICATION[^\]]*\]', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
        foreach ($m in $ncMatches) {
            $clarificationMarkers.Add($m.Value)
        }
        if ($clarificationMarkers.Count -gt 0) {
            $blockingReasons.Add("spec.md still contains $($clarificationMarkers.Count) unresolved [NEEDS CLARIFICATION] marker(s).")
        }

        # 3. Check for unreplaced template placeholders
        $placeholderPatterns = @(
            '\[FEATURE NAME\]',
            '\[Brief Title\]',
            '\[DATE\]',
            '\[###-feature-name\]',
            'User description:\s*"\$ARGUMENTS"',
            '\[Describe this user journey in plain language\]',
            '\[initial state\]',
            '\[expected outcome\]',
            '\[Entity 1\]',
            '\[boundary condition\]',
            '\[error scenario\]'
        )
        foreach ($pat in $placeholderPatterns) {
            if ($scanText -match $pat) {
                $blockingReasons.Add("spec.md contains unreplaced template placeholder matching '$pat'.")
            }
        }

        # 4. Check mandatory Spec-Kit sections
        $requiredHeadings = @(
            @{ Name = 'User Scenarios & Testing'; Pattern = '(?m)^##\s+User Scenarios\s*&\s*Testing\b' },
            @{ Name = 'Requirements'; Pattern = '(?m)^##\s+(Functional\s+)?Requirements\b' },
            @{ Name = 'Success Criteria'; Pattern = '(?m)^##\s+Success Criteria\b' }
        )
        foreach ($req in $requiredHeadings) {
            if ($scanText -notmatch $req.Pattern) {
                $missingSections.Add($req.Name)
                $blockingReasons.Add("Missing mandatory section in spec.md: '## $($req.Name)'.")
            }
        }
    }
}

# 5. Validate checklists/requirements.md and any additional checklists/*.md files
if (-not (Test-Path -LiteralPath $checklistFile -PathType Leaf)) {
    $blockingReasons.Add("Spec quality checklist not found: $checklistFile")
} else {
    $checklistFiles = @(Get-ChildItem -LiteralPath $checklistsDir -Filter '*.md' -File -ErrorAction SilentlyContinue | Sort-Object Name)
    $reqTotal = 0
    foreach ($cf in $checklistFiles) {
        $isReqChecklist = ($cf.Name -ieq 'requirements.md')
        $rawChecklist = [System.IO.File]::ReadAllText($cf.FullName, [System.Text.Encoding]::UTF8)
        $cLines = $rawChecklist -split "\r?\n"
        $inFence = $false
        $fileTotal = 0
        $fileChecked = 0
        $fileUnchecked = 0
        foreach ($line in $cLines) {
            if ($line -match '^\s*(```|~~~)') {
                $inFence = -not $inFence
                continue
            }
            if (-not $inFence -and $line -match '^\s*-\s*\[([ xX])\]\s+(.+?)\s*$') {
                $checklistTotal++
                $fileTotal++
                if ($isReqChecklist) { $reqTotal++ }
                $mark = $Matches[1]
                $itemText = $Matches[2]
                if ($mark -eq ' ') {
                    $checklistUnchecked++
                    $fileUnchecked++
                    $prefix = if ($isReqChecklist) { '' } else { "[$($cf.Name)] " }
                    $uncheckedItems.Add("$prefix$itemText")
                } else {
                    $checklistChecked++
                    $fileChecked++
                }
            }
        }
        if ($fileUnchecked -gt 0) {
            $blockingReasons.Add("checklists/$($cf.Name) has $fileUnchecked unchecked item(s) ($fileChecked/$fileTotal passing).")
        }
    }

    if ($reqTotal -eq 0) {
        $blockingReasons.Add("checklists/requirements.md contains 0 validation checkbox items.")
    }
}

# 6. Promote Status -> Ready when -Promote is passed and all quality checks pass
if ($Promote -and $blockingReasons.Count -eq 0) {
    if ($statusValue -cne 'Ready') {
        $eol = if ($rawSpec.Contains("`r`n")) { "`r`n" } else { "`n" }
        $rawLines = $rawSpec -split "\r?\n"
        $inFence = $false
        $replaced = $false
        for ($i = 0; $i -lt $rawLines.Count; $i++) {
            $line = $rawLines[$i]
            if ($line -match '^\s*(```|~~~)') {
                $inFence = -not $inFence
                continue
            }
            if (-not $inFence -and -not $replaced -and $line -match '^(\*\*Status\*\*:\s*)(.+?)\s*$') {
                $rawLines[$i] = "$($Matches[1])Ready"
                $replaced = $true
                break
            }
        }
        if ($replaced) {
            $updatedSpec = $rawLines -join $eol
            $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
            [System.IO.File]::WriteAllText($specFile, $updatedSpec, $utf8NoBom)
            $statusValue = 'Ready'
            $promoted = $true
        }
    }
}

# 7. Final readiness requirement: Status MUST be Ready
if ($statusValue -ine 'Ready') {
    $displayStatus = if ($statusValue) { $statusValue } else { '<missing>' }
    $blockingReasons.Add("spec.md Status is '$displayStatus' (must be 'Ready' before proceeding to /speckit-plan).")
}

$isReady = ($blockingReasons.Count -eq 0) -and ($statusValue -ieq 'Ready')

$result = [PSCustomObject]@{
    ready                   = $isReady
    status                  = $statusValue
    promoted                = $promoted
    featureDir              = $FeatureDir
    specFile                = $specFile
    checklistFile           = $checklistFile
    checklistTotal          = $checklistTotal
    checklistChecked        = $checklistChecked
    checklistUnchecked      = $checklistUnchecked
    uncheckedItems          = @($uncheckedItems)
    needsClarificationCount = $clarificationMarkers.Count
    missingSections         = @($missingSections)
    blockingReasons         = @($blockingReasons)
}

if ($Json) {
    $result | ConvertTo-Json -Compress -Depth 5
} else {
    if ($isReady) {
        $promoNote = if ($promoted) { ' (promoted from Draft -> Ready)' } else { '' }
        Write-Output "READY: $specFile | Status: $statusValue$promoNote | Checklist: $checklistChecked/$checklistTotal passing"
    } else {
        [Console]::Error.WriteLine("NOT READY: $specFile | Status: $statusValue | Checklist: $checklistChecked/$checklistTotal passing")
        foreach ($reason in $blockingReasons) {
            [Console]::Error.WriteLine("  - $reason")
        }
        foreach ($item in $uncheckedItems) {
            [Console]::Error.WriteLine("    [ ] $item")
        }
    }
}

if ($isReady) { exit 0 } else { exit 1 }
