# Data hygiene

Every chapter version is SHA-256 bound. Ratings include a named human, signature, source hash, codebook version and hash, rationale, and passage anchors. A changed source hash makes all downstream ratings stale. Formula, audit, and attestation records are append-only.

PromptMaster receives selected editorial context only. It never receives CLS, BIS, SII, MRF, Omega results, the 109.5 gate, or development milestones. SPSS exports are human-approved, hashed manifests for transfer to an isolated workstation.

