# Research

- Reuse `toSafeHttpsUrl` (GL-71) for links; no new link logic.
- Reuse the Ask AI path (`submitMessage(..., {newThread: true})`) for the walkthrough, as GL-69 established.
- Category literals mirror the API's block schema enum.
- Filter state is local to the view, so it resets when the view unmounts.
