# UI Contract: Profile & Resume

| Element | Accessible name / test id | Behaviour |
| --- | --- | --- |
| Sidebar entry | "Chat", `sidebar-nav-chat` | `aria-current="page"` when chat is shown |
| Sidebar entry | "Profile & Resume", `sidebar-nav-profile` | Same, for the profile view |
| View root | `profile-resume-view` | Rendered only on the profile view |
| Sections | headings "Experience", "Skills", "AWS certifications" | Absent when the list is empty |
| GitHub | link "GitHub" | `target="_blank"`, `rel="noopener noreferrer"` |
| Copy | `copy-email-button` | "Copy email" → "Copied email" (2 s) or "Copy failed" |
| Ask AI | button "Ask AI about my experience" | New thread, one `POST /api/chat` with empty `history` |

In the collapsed sidebar the entries are icon buttons with the same names. Choosing an entry closes
the mobile drawer. The request body of `/api/chat` is unchanged.
