# Contract: consumed `POST /api/chat` frames

`data: {"type":"text_delta","delta":"..."}` | `data: {"type":"ui_block","block":{...}}` |
`data: {"type":"error","message":"..."}` | `data: {"type":"done"}`

Unrecognised frame types (including `follow_ups`) and invalid blocks are ignored.
