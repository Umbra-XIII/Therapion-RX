# Before real patient data: legal and privacy checklist

Real patient data waits until every item here is done.

- [ ] A lawyer checks the DPIA (`Therapion-DPIA.md`) against Jordan's Personal Data Protection Law No. 24 of 2023 and pharmacy law, including the legal basis and the 10-year retention period.
- [ ] Both co-founders agree the DPIA, then it is signed and dated.
- [ ] A data protection officer is appointed (Article 11 of the Jordanian law covers sensitive data, which includes health data).
- [ ] A breach plan covers notifying affected patients within 24 hours and the authority within 72 hours of finding a serious breach (Article 20).
- [ ] Erasing a patient who has past sales works (planned migration 0019).
- [ ] Old data is deleted automatically at the agreed limits.
- [ ] Two-step sign-in, a password policy and tested backups are in place.
- [ ] Test accounts and simple passwords are removed.
- [ ] Data agreements are signed with Supabase, and later the AI provider.
- [ ] Patient names, IDs and phone numbers are removed on the server before any AI request.
- [ ] The clinical safety checks are assessed for medical device rules.
- [ ] The laws are checked again for every country Therapion opens in.

Source: Personal Data Protection Law No. 24 of 2023, English version published by the Ministry of Digital Economy and Entrepreneurship: https://www.modee.gov.jo/EBV4.0/Root_Storage/AR/11/PDP_Law_-_English_Version1.pdf
