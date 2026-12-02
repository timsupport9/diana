# Lucky + ExpertHub remediation integration report

## Integration decision

`lucky-main` remains the canonical application. It is a CommonJS Express/MySQL application with browser-native JavaScript dashboards. The ExpertHub remediation archive is a TypeScript/React/Prisma workspace monorepo. Directly copying its `.ts`, `.tsx`, Prisma schema, workspace manifests or ESM imports into Lucky would break runtime and database compatibility.

The integration therefore preserves Lucky's runtime and schema, carries over compatible security hardening, and records a module-by-module compatibility map for safe feature parity work.

## Changes applied in this update

- Hardened production configuration: JWT secrets must be distinct, non-placeholder random values of at least 32 characters; production requires a configured database and a non-wildcard CORS origin.
- Reworked Socket.IO authentication to reject missing/invalid tokens.
- Consultation room joins now require an authoritative database membership check (`consultations.user_id` or `consultations.expert_id`), except platform administrators. Database errors and missing DB fail closed.
- Typing events are accepted only for consultation rooms the socket has successfully joined; consultation IDs are validated.
- Added `src/integrations/experthub-module-compatibility.json` as a machine-readable map of all ExpertHub API modules to likely existing Lucky implementation paths.


## ExpertHub frontend feature coverage map

| ExpertHub web feature | Lucky candidate UI files | Assessment |
| `academic-assistant` | `public/dashboards/user/academic.js`, `public/js/dashboards/institution/academic-intervention.js` | Candidate present; verify workflow |
| `analytics-reporting` | No filename-level candidate found | Gap review required |
| `appointments` | `public/dashboards/expert/availability.js`, `public/dashboards/user/consultations.js`, `public/dashboards/expert/group-consultations.js`, `public/dashboards/expert/consultations.js`, `public/js/dashboards/admin/consultations.js` | Candidate present; verify workflow |
| `assessments` | `public/dashboards/user/assessments.js`, `public/js/dashboards/institution/assessments.js` | Candidate present; verify workflow |
| `automation-workflows` | No filename-level candidate found | Gap review required |
| `business-intelligence` | `public/dashboards/expert/course-analytics.js`, `public/dashboards/expert/analytics.js`, `public/js/dashboards/admin/analytics.js`, `public/js/dashboards/admin/tenant-usage-analytics.js`, `public/js/dashboards/institution/analytics.js`, `public/js/dashboards/institution/cohorts-analytics.js`, `public/dashboards/user/parent-progress-reports.js`, `public/js/dashboards/institution/scheduled-reports.js`, `public/js/dashboards/institution/report-builder.js`, `public/js/dashboards/institution/reports.js` | Candidate present; verify workflow |
| `career-intelligence` | `public/dashboards/user/career.js` | Candidate present; verify workflow |
| `certificates` | `public/dashboards/user/certificates.js` | Candidate present; verify workflow |
| `commerce` | `public/dashboards/user/wallet.js` | Candidate present; verify workflow |
| `competency-intelligence` | `public/dashboards/user/competency-matrix.js`, `public/js/dashboards/institution/competency-tracking.js`, `public/dashboards/user/skills.js`, `public/js/dashboards/institution/skills-gap.js`, `public/js/dashboards/institution/skills.js` | Candidate present; verify workflow |
| `consultations` | `public/dashboards/user/consultations.js`, `public/dashboards/expert/group-consultations.js`, `public/dashboards/expert/consultations.js`, `public/js/dashboards/admin/consultations.js` | Candidate present; verify workflow |
| `corporate-training` | No filename-level candidate found | Gap review required |
| `course-authoring` | No filename-level candidate found | Gap review required |
| `course-discovery` | No filename-level candidate found | Gap review required |
| `crm-success` | No filename-level candidate found | Gap review required |
| `developer-integrations` | No filename-level candidate found | Gap review required |
| `enterprise-ops` | No filename-level candidate found | Gap review required |
| `events` | `public/dashboards/user/events.js`, `public/dashboards/expert/events.js`, `public/js/dashboards/admin/events.js` | Candidate present; verify workflow |
| `examination-integrity` | No filename-level candidate found | Gap review required |
| `file-management` | No filename-level candidate found | Gap review required |
| `gamification` | `public/js/dashboards/admin/loyalty-management.js` | Candidate present; verify workflow |
| `governance-compliance` | No filename-level candidate found | Gap review required |
| `identity` | No filename-level candidate found | Gap review required |
| `institutions-management` | No filename-level candidate found | Gap review required |
| `learning-paths` | `public/dashboards/user/learning-paths.js`, `public/js/dashboards/institution/learning-paths.js` | Candidate present; verify workflow |
| `learning-player` | No filename-level candidate found | Gap review required |
| `live-room` | No filename-level candidate found | Gap review required |
| `marketplace` | `public/js/dashboards/institution/marketplace.js` | Candidate present; verify workflow |
| `mentorship` | `public/dashboards/user/mentorship.js`, `public/dashboards/user/mentorship-milestones.js`, `public/dashboards/expert/mentorship.js` | Candidate present; verify workflow |
| `messaging` | No filename-level candidate found | Gap review required |
| `notifications` | `public/dashboards/user/notifications.js`, `public/dashboards/expert/notifications.js` | Candidate present; verify workflow |
| `payments` | No filename-level candidate found | Gap review required |
| `referrals` | `public/dashboards/user/referrals.js` | Candidate present; verify workflow |
| `resources` | `public/dashboards/user/resources.js` | Candidate present; verify workflow |
| `reviews` | `public/dashboards/expert/reviews.js`, `public/js/dashboards/admin/reviews.js` | Candidate present; verify workflow |
| `scheduling` | No filename-level candidate found | Gap review required |
| `search` | `public/js/dashboards/institution/research-projects.js` | Candidate present; verify workflow |
| `subscriptions` | No filename-level candidate found | Gap review required |
| `support-disputes` | No filename-level candidate found | Gap review required |
| `timetable-optimization` | No filename-level candidate found | Gap review required |
| `trust-safety` | `public/js/dashboards/admin/moderation-queue.js`, `public/js/dashboards/institution/examination-moderation.js`, `public/js/dashboards/admin/digital-trust-console.js`, `public/js/dashboards/admin/incident-command.js` | Candidate present; verify workflow |
| `virtual-labs` | `public/dashboards/user/virtual-labs.js` | Candidate present; verify workflow |
| `wallet` | `public/dashboards/user/wallet.js` | Candidate present; verify workflow |
| `withdrawals` | `public/dashboards/expert/withdrawals.js` | Candidate present; verify workflow |
| `workflow-orchestration` | `public/js/dashboards/admin/workflows.js`, `public/js/dashboards/institution/attendance-automation.js` | Candidate present; verify workflow |

Machine-readable version: `src/integrations/experthub-feature-compatibility.json`.

## Compatibility boundaries

- Lucky's 50 numbered MySQL migrations are retained. The ExpertHub Prisma schema/migration cannot be applied to Lucky's MySQL schema as a drop-in replacement.
- ExpertHub React feature components are not loaded into Lucky's browser runtime; Lucky retains its existing HTML/CSS/browser-JS dashboard architecture.
- ExpertHub TypeScript backend services are not copied as executable modules because Lucky uses CommonJS and its existing MySQL query/service contracts.
- No fake payment, booking, realtime, or production-storage implementations have been introduced.

## ExpertHub API module coverage map

| ExpertHub module | Lucky candidate files | Assessment |
|---|---|---|
| `academic-assistant` | `public/js/dashboards/institution/academic-intervention.js` | Candidate present; verify behaviour |
| `administration` | `public/js/dashboards/admin/contract-administration.js` | Candidate present; verify behaviour |
| `ai-governance` | `public/js/dashboards/admin/ai-governance.js` | Candidate present; verify behaviour |
| `analytics` | `src/routes/analytics.js`, `src/routes/institution/analytics.js`, `src/routes/institutions/analytics.js`, `public/js/dashboards/admin/analytics.js`, `public/js/dashboards/admin/tenant-usage-analytics.js`, `public/js/dashboards/institution/analytics.js`, `public/js/dashboards/institution/cohorts-analytics.js` | Candidate present; verify behaviour |
| `api-lifecycle` | `src/routes/api-lifecycle.js`, `src/services/api-lifecycle-service.js` | Candidate present; verify behaviour |
| `appointments` | `src/routes/availability.js`, `src/routes/consultations.js`, `public/js/dashboards/admin/consultations.js` | Candidate present; verify behaviour |
| `assessments` | `src/routes/assessments.js`, `src/routes/rich-assessments.js`, `src/routes/institution/assessments.js`, `src/routes/institutions/assessments.js`, `public/js/dashboards/institution/assessments.js` | Candidate present; verify behaviour |
| `audit` | `src/routes/audit-stream.js`, `src/automation/workflow-audit.js`, `src/compliance/accessibility-audit-engine.js`, `public/js/dashboards/admin/audit-logs.js` | Candidate present; verify behaviour |
| `authorization` | No filename-level candidate found | Gap review required |
| `automation` | `src/routes/refund-automation.js`, `src/services/refund-automation-service.js`, `src/automation/workflow-audit.js`, `src/automation/automated-renewals.js`, `src/automation/automated-escalations.js`, `src/automation/automated-report-generation.js`, `src/automation/workflow-retry-manager.js`, `src/automation/workflow-template-engine.js`, `src/automation/workflow-notification-engine.js`, `src/automation/automated-followups.js`, `src/automation/workflow-condition-engine.js`, `src/automation/workflow-scheduler.js`, `src/automation/workflow-execution.js`, `src/automation/automated-onboarding.js`, `src/automation/workflow-registry.js` | Candidate present; verify behaviour |
| `business-intelligence` | `src/routes/analytics.js`, `src/routes/institution/analytics.js`, `src/routes/institutions/analytics.js`, `public/js/dashboards/admin/analytics.js`, `public/js/dashboards/admin/tenant-usage-analytics.js`, `public/js/dashboards/institution/analytics.js`, `public/js/dashboards/institution/cohorts-analytics.js`, `src/routes/institutional-scheduled-reports.js`, `src/routes/reports-export.js`, `src/routes/institution/reports.js`, `src/routes/institutions/reports.js`, `src/automation/automated-report-generation.js`, `src/compliance/compliance-report-generator.js`, `public/js/dashboards/institution/scheduled-reports.js`, `public/js/dashboards/institution/report-builder.js` | Candidate present; verify behaviour |
| `capacity-planning` | `public/js/dashboards/admin/platform-capacity-planning.js` | Candidate present; verify behaviour |
| `career-intelligence` | No filename-level candidate found | Gap review required |
| `certificates` | `src/routes/certificates-engine.js`, `src/routes/certificates.js`, `src/routes/institution/certificates.js`, `src/routes/institutions/certificates.js` | Candidate present; verify behaviour |
| `commerce` | `src/routes/payments.js`, `src/routes/subscriptions-billing.js`, `src/routes/webhooks-subscriptions.js`, `src/routes/subscriptions.js` | Candidate present; verify behaviour |
| `communication` | `src/routes/communication-architecture.js`, `src/services/communication-architecture-service.js` | Candidate present; verify behaviour |
| `communication-architecture` | `src/routes/communication-architecture.js`, `src/services/communication-architecture-service.js` | Candidate present; verify behaviour |
| `competency-intelligence` | `public/js/dashboards/institution/competency-tracking.js`, `src/routes/institution/skills.js`, `src/routes/institutions/skills.js`, `public/js/dashboards/institution/skills-gap.js`, `public/js/dashboards/institution/skills.js` | Candidate present; verify behaviour |
| `compliance` | `src/routes/tax-compliance.js`, `src/compliance/compliance-report-generator.js`, `src/compliance/compliance-obligation-tracker.js`, `src/compliance/regulatory-register.js`, `src/compliance/accessibility-audit-engine.js`, `src/compliance/compliance-evidence-manager.js`, `src/compliance/cross-border-data-controls.js`, `src/compliance/policy-version-manager.js`, `src/compliance/consent-purpose-manager.js`, `src/compliance/data-retention-policy.js`, `src/compliance/vendor-risk-assessment.js`, `public/js/dashboards/admin/accessibility-compliance.js`, `public/js/dashboards/institution/compliance.js` | Candidate present; verify behaviour |
| `consultations` | `src/routes/consultations.js`, `public/js/dashboards/admin/consultations.js` | Candidate present; verify behaviour |
| `content-management` | `src/routes/content-rights.js`, `src/services/content-rights-service.js`, `src/security/upload-content-validator.js`, `public/js/dashboards/admin/content-governance.js` | Candidate present; verify behaviour |
| `content-rights` | `src/routes/content-rights.js`, `src/services/content-rights-service.js` | Candidate present; verify behaviour |
| `cost-management` | `src/routes/cost-management.js`, `src/services/cost-management-service.js` | Candidate present; verify behaviour |
| `course-catalog` | `src/routes/eschool.js`, `src/services/eschool-service.js` | Candidate present; verify behaviour |
| `crm` | No filename-level candidate found | Gap review required |
| `customer-success` | `public/js/dashboards/admin/customer-success-management.js` | Candidate present; verify behaviour |
| `data-governance` | `src/routes/data-quality.js`, `src/services/data-quality-service.js`, `public/js/dashboards/admin/data-quality-console.js`, `src/routes/dsar-privacy.js`, `src/routes/privacy.js`, `src/routes/tax-compliance.js`, `src/compliance/compliance-report-generator.js`, `src/compliance/compliance-obligation-tracker.js`, `src/compliance/regulatory-register.js`, `src/compliance/accessibility-audit-engine.js`, `src/compliance/compliance-evidence-manager.js`, `src/compliance/cross-border-data-controls.js`, `src/compliance/policy-version-manager.js`, `src/compliance/consent-purpose-manager.js`, `src/compliance/data-retention-policy.js` | Candidate present; verify behaviour |
| `developer-platform` | `src/routes/developer-platform.js`, `src/services/developer-platform-service.js` | Candidate present; verify behaviour |
| `digital-assets` | `src/routes/digital-products.js`, `src/routes/uploads.js` | Candidate present; verify behaviour |
| `digital-trust` | `src/routes/digital-trust.js`, `src/services/digital-trust-service.js`, `public/js/dashboards/admin/digital-trust-console.js` | Candidate present; verify behaviour |
| `document-management` | `src/services/document-generation-service.js`, `src/routes/uploads.js` | Candidate present; verify behaviour |
| `enterprise-services` | `src/routes/service-packages.js`, `src/routes/service-contracts.js`, `src/routes/enterprise-onboarding.js` | Candidate present; verify behaviour |
| `eschool` | `src/routes/eschool.js`, `src/services/eschool-service.js` | Candidate present; verify behaviour |
| `events` | `src/routes/events-rsvp.js`, `public/js/dashboards/admin/events.js` | Candidate present; verify behaviour |
| `examination` | `src/routes/examination-integrity.js`, `src/services/examination-integrity-service.js`, `public/js/dashboards/institution/examination-management.js`, `public/js/dashboards/institution/examination-moderation.js` | Candidate present; verify behaviour |
| `examination-integrity` | `src/routes/examination-integrity.js`, `src/services/examination-integrity-service.js` | Candidate present; verify behaviour |
| `expansion-control` | `src/routes/expansion-control.js`, `src/services/expansion-control-service.js` | Candidate present; verify behaviour |
| `experimentation` | `src/routes/platform-experimentation.js`, `src/routes/experimentation.js`, `src/services/experimentation-service.js`, `src/services/platform-experimentation-service.js` | Candidate present; verify behaviour |
| `experts` | `src/routes/experts.js`, `public/js/dashboards/admin/experts.js` | Candidate present; verify behaviour |
| `financial-risk` | `public/js/dashboards/admin/fraud.js`, `src/routes/chargebacks.js`, `src/services/chargeback-service.js`, `public/js/dashboards/admin/chargeback-management.js`, `src/compliance/vendor-risk-assessment.js`, `public/js/dashboards/institution/institutional-risk-register.js` | Candidate present; verify behaviour |
| `gamification` | `src/routes/streaks.js`, `src/routes/loyalty-programmes.js`, `src/services/loyalty-service.js`, `public/js/dashboards/admin/loyalty-management.js` | Candidate present; verify behaviour |
| `identity` | `src/integrations/identity-verification-provider.js` | Candidate present; verify behaviour |
| `identity-management` | `src/routes/auth.js`, `src/security/security-alert-escalation.js`, `src/security/credential-leak-monitor.js`, `src/security/api-abuse-detection.js`, `src/security/encryption-key-manager.js`, `src/security/file-malware-scanner.js`, `src/security/account-takeover-detection.js`, `src/security/security-policy-engine.js`, `src/security/session-anomaly-detection.js`, `src/security/security-posture-monitor.js`, `src/security/secret-rotation-manager.js`, `src/security/device-trust.js`, `src/security/upload-content-validator.js`, `src/security/privileged-access-review.js`, `src/security/sensitive-action-approval.js` | Candidate present; verify behaviour |
| `incident-management` | `src/routes/incident-management.js`, `src/services/incident-management-service.js` | Candidate present; verify behaviour |
| `information-lifecycle` | `src/routes/information-lifecycle.js`, `src/services/information-lifecycle-service.js` | Candidate present; verify behaviour |
| `infrastructure-costs` | `src/routes/infrastructure-costs.js`, `src/services/infrastructure-costs-service.js`, `public/js/dashboards/admin/infrastructure-costs.js` | Candidate present; verify behaviour |
| `institutions` | `src/routes/admin-institutions.js`, `src/routes/institutions/misc.js`, `src/routes/institutions/assessments.js`, `src/routes/institutions/mon`, `src/routes/institutions/index.js`, `src/routes/institutions/cohorts.js`, `src/routes/institutions/reports.js`, `src/routes/institutions/profile.js`, `src/routes/institutions/sessions.js`, `src/routes/institutions/programmes.js`, `src/routes/institutions/governance.js`, `src/routes/institutions/trainees.js`, `src/routes/institutions/analytics.js`, `src/routes/institutions/skills.js`, `src/routes/institutions/certificates.js` | Candidate present; verify behaviour |
| `integration-marketplace` | `src/routes/integration-marketplace.js`, `src/services/integration-marketplace-service.js` | Candidate present; verify behaviour |
| `integrations` | `src/integrations/sms-provider-fallback.js`, `src/integrations/google-drive.js`, `src/integrations/salesforce.js`, `src/integrations/mpesa-daraja.js`, `src/integrations/quickbooks.js`, `src/integrations/s3-storage.js`, `src/integrations/geolocation-provider.js`, `src/integrations/google-maps.js`, `src/integrations/whatsapp-business.js`, `src/integrations/jitsi.js`, `src/integrations/microsoft-teams.js`, `src/integrations/zoom.js`, `src/integrations/google-meet.js`, `src/integrations/vonage.js`, `src/integrations/identity-verification-provider.js` | Candidate present; verify behaviour |
| `intellectual-property` | `src/routes/intellectual-property.js`, `src/services/intellectual-property-service.js` | Candidate present; verify behaviour |
| `learners` | `src/routes/user.js`, `public/js/dashboards/admin/users.js` | Candidate present; verify behaviour |
| `learning` | `src/routes/learning-paths.js`, `public/js/dashboards/admin/learning.js`, `public/js/dashboards/institution/learning-paths.js` | Candidate present; verify behaviour |
| `learning-experience` | `src/routes/eschool.js`, `src/services/eschool-service.js`, `src/routes/learning-paths.js`, `public/js/dashboards/admin/learning.js`, `public/js/dashboards/institution/learning-paths.js`, `src/routes/progress.js` | Candidate present; verify behaviour |
| `learning-pathways` | `src/routes/learning-paths.js`, `public/js/dashboards/institution/learning-paths.js`, `public/js/dashboards/admin/learning.js` | Candidate present; verify behaviour |
| `localization` | `src/routes/localization.js`, `src/services/localization-service.js` | Candidate present; verify behaviour |
| `marketplace` | `src/routes/integration-marketplace.js`, `src/routes/marketplace-matching.js`, `src/services/integration-marketplace-service.js`, `public/js/dashboards/institution/marketplace.js` | Candidate present; verify behaviour |
| `mentorship` | `src/routes/mentorship.js`, `src/routes/mentorship-sessions.js` | Candidate present; verify behaviour |
| `multi-region` | `src/routes/multi-region.js`, `src/services/multi-region-service.js`, `public/js/dashboards/admin/multi-region-control.js` | Candidate present; verify behaviour |
| `notifications` | `src/routes/notifications.js` | Candidate present; verify behaviour |
| `offline-engine` | `src/routes/offline-engine.js`, `src/services/offline-engine-service.js` | Candidate present; verify behaviour |
| `organizations` | `src/routes/organizations.js`, `src/services/organizations-service.js` | Candidate present; verify behaviour |
| `partnerships` | No filename-level candidate found | Gap review required |
| `payments` | `src/routes/payments.js` | Candidate present; verify behaviour |
| `platform-experimentation` | `src/routes/platform-experimentation.js`, `src/services/platform-experimentation-service.js` | Candidate present; verify behaviour |
| `platform-health` | `src/routes/platform-health.js`, `src/services/platform-health-service.js` | Candidate present; verify behaviour |
| `privacy-management` | `src/routes/dsar-privacy.js`, `src/routes/privacy.js`, `src/routes/consent.js`, `src/compliance/consent-purpose-manager.js`, `public/js/components/cookie-consent.js` | Candidate present; verify behaviour |
| `professional-accreditation` | `src/routes/professional-accreditation.js`, `src/services/professional-accreditation-service.js` | Candidate present; verify behaviour |
| `professional-marketplace` | `src/routes/integration-marketplace.js`, `src/routes/marketplace-matching.js`, `src/services/integration-marketplace-service.js`, `public/js/dashboards/institution/marketplace.js`, `src/routes/experts.js`, `public/js/dashboards/admin/experts.js` | Candidate present; verify behaviour |
| `recommendations` | `src/routes/recommendation-feedback.js`, `src/services/recommendation-feedback-service.js`, `src/routes/marketplace-matching.js` | Candidate present; verify behaviour |
| `referrals` | `src/routes/referrals.js` | Candidate present; verify behaviour |
| `reporting` | No filename-level candidate found | Gap review required |
| `research-innovation` | `src/routes/research-innovation.js`, `src/services/research-innovation-service.js` | Candidate present; verify behaviour |
| `resource-optimization` | `public/js/dashboards/admin/platform-capacity-planning.js`, `src/routes/infrastructure-costs.js`, `src/services/infrastructure-costs-service.js`, `public/js/dashboards/admin/infrastructure-costs.js` | Candidate present; verify behaviour |
| `resources` | No filename-level candidate found | Gap review required |
| `revenue-intelligence` | `public/js/dashboards/admin/finance.js`, `src/routes/payouts.js`, `src/routes/payout-reconciliation.js`, `public/js/dashboards/admin/payouts.js`, `public/js/dashboards/admin/payout-reconciliation.js`, `src/routes/commission-management.js`, `src/services/commission-service.js`, `public/js/dashboards/admin/commission-management.js` | Candidate present; verify behaviour |
| `reviews` | `src/routes/course-reviews.js`, `public/js/dashboards/admin/reviews.js` | Candidate present; verify behaviour |
| `rules-engine` | `src/routes/rules-engine.js`, `src/services/rules-engine-service.js` | Candidate present; verify behaviour |
| `search` | `src/routes/research-innovation.js`, `src/routes/saved-searches.js`, `src/routes/search.js`, `src/routes/catalog-search.js`, `src/services/research-innovation-service.js`, `public/js/dashboards/institution/research-projects.js` | Candidate present; verify behaviour |
| `service-catalogue` | `public/js/dashboards/admin/service-catalogue.js` | Candidate present; verify behaviour |
| `service-level-management` | `src/routes/service-level-management.js`, `src/services/service-level-management-service.js` | Candidate present; verify behaviour |
| `subscriptions` | `src/routes/subscriptions-billing.js`, `src/routes/webhooks-subscriptions.js`, `src/routes/subscriptions.js` | Candidate present; verify behaviour |
| `support` | `src/routes/support.js`, `public/js/dashboards/admin/support.js` | Candidate present; verify behaviour |
| `threat-detection` | `src/security/security-alert-escalation.js`, `src/security/credential-leak-monitor.js`, `src/security/api-abuse-detection.js`, `src/security/encryption-key-manager.js`, `src/security/file-malware-scanner.js`, `src/security/account-takeover-detection.js`, `src/security/security-policy-engine.js`, `src/security/session-anomaly-detection.js`, `src/security/security-posture-monitor.js`, `src/security/secret-rotation-manager.js`, `src/security/device-trust.js`, `src/security/upload-content-validator.js`, `src/security/privileged-access-review.js`, `src/security/sensitive-action-approval.js`, `src/security/security-event-correlator.js` | Candidate present; verify behaviour |
| `timetable-optimization` | `src/routes/timetable-optimization.js`, `src/services/timetable-optimization-service.js` | Candidate present; verify behaviour |
| `trust-safety` | `src/routes/moderation.js`, `public/js/dashboards/admin/moderation-queue.js`, `public/js/dashboards/institution/examination-moderation.js`, `src/routes/digital-trust.js`, `src/services/digital-trust-service.js`, `public/js/dashboards/admin/digital-trust-console.js`, `src/routes/incident-management.js`, `src/services/incident-management-service.js`, `public/js/dashboards/admin/incident-command.js` | Candidate present; verify behaviour |
| `users` | `public/js/dashboards/admin/users.js` | Candidate present; verify behaviour |
| `virtual-laboratories` | `src/routes/virtual-laboratories.js`, `src/services/virtual-laboratories-service.js` | Candidate present; verify behaviour |
| `vulnerability-management` | `src/routes/vulnerability-management.js`, `src/services/vulnerability-management-service.js` | Candidate present; verify behaviour |
| `wallets` | `src/routes/payments.js` | Candidate present; verify behaviour |
| `withdrawals` | No filename-level candidate found | Gap review required |
| `workflow-orchestration` | `src/automation/workflow-audit.js`, `src/automation/workflow-retry-manager.js`, `src/automation/workflow-template-engine.js`, `src/automation/workflow-notification-engine.js`, `src/automation/workflow-condition-engine.js`, `src/automation/workflow-scheduler.js`, `src/automation/workflow-execution.js`, `src/automation/workflow-registry.js`, `src/automation/workflow-engine.js`, `src/automation/workflow-approval-engine.js`, `public/js/dashboards/admin/workflows.js`, `src/routes/refund-automation.js`, `src/services/refund-automation-service.js`, `src/automation/automated-renewals.js`, `src/automation/automated-escalations.js` | Candidate present; verify behaviour |

**Important:** a filename match is not proof of complete feature parity. Each candidate must be checked for route mounting, database persistence, authorization, validation, UI binding, tests and operational behaviour.

## Outstanding items carried forward from the ExpertHub remediation archive

The source archive itself explicitly says it is a remediation patch and not production-release approval. These blockers remain relevant and are not claimed as solved by this Lucky integration:

- Complete and verify database migration history against the actual production schema.
- Generate and commit a dependency lockfile and perform clean dependency installation.
- Verify production build and runtime dependency boundaries.
- Complete real service composition for payment, consultation and appointment business routes.
- Connect realtime access to durable consultation/conversation/cohort entitlements (Lucky now enforces consultation membership, but does not thereby implement every realtime entitlement type).
- Complete refresh-token rotation, reuse detection, logout revocation and CSRF/Origin protections end-to-end.
- Implement private object storage, streaming upload limits, file signature validation, malware scanning and signed downloads before enabling production uploads.
- Add and execute acceptance tests for registration, courses, booking, payment, refunds, institution isolation, privacy, worker retry/idempotency and browser workflows.
- Complete metrics/docs access restrictions, backup encryption, retention, restore drills, RPO/RTO and incident runbooks.
- Verify external MySQL, Redis if adopted, object storage, email/SMS, payment sandbox credentials, CORS, DNS/TLS and callback delivery in staging.

## Verification performed

- `npm run lint` — passed (Node.js syntax checks across project JavaScript files).
- `npm run check:routes` — passed (`singularExists=true`, `pluralExists=true`, no route mismatches).
- `npm run test:unit` — passed (13 unit test files).
- `npm test` — started successfully; build verification and the first 13 unit suites passed, then the integration suite stopped because `express` is not installed (`MODULE_NOT_FOUND`).
- Full dependency-backed integration tests, database migration tests, browser tests and live hosting deployment remain unverified because project dependencies/services/credentials are not provisioned in this environment.

## Safe next steps

1. Install dependencies in a clean environment and run `npm test`, `npm run verify:all`.
2. Apply migrations to a disposable MySQL database first; inspect schema drift and rollback strategy.
3. Add integration tests for unauthorized Socket.IO room joins and valid consultation participants.
4. Complete the module parity checklist against the exact Lucky route/service/UI files listed above.
5. Stage payment providers and callbacks using sandbox credentials before production activation.

## Files changed

- `src/config.js`
- `src/lib/socket.js`
- `src/integrations/experthub-module-compatibility.json`
- `src/integrations/experthub-feature-compatibility.json`
- `docs/upgrade/experthub-remediation/INTEGRATION_REPORT.md`


## Follow-on implementation

See `NEXT_STAGE_2_REPORT.md` for the next implementation stage covering refresh-token rotation, password-reset delivery and one-time consumption, upload signature/path validation, institution-role schema alignment, verification results and remaining production blockers.
