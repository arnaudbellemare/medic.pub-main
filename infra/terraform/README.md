# Medic.pub AWS Terraform baseline

This stack creates a two-AZ VPC, public HTTPS ALB, private ECS Fargate services, Multi-AZ RDS PostgreSQL, private KMS-encrypted S3 buckets, ECR repositories, Secrets Manager, CloudWatch logs/alarms, and least-privilege task roles.

## Deployment gates

1. Sign the applicable AWS agreement/BAA and approve the AWS region and data-residency policy.
2. Create an ACM certificate and pass its ARN as `certificate_arn`.
3. Build and push immutable web/server images, then pass their URIs.
4. Run `terraform init`, `terraform plan`, and obtain an infrastructure review before `terraform apply`.
5. Populate the created runtime secret as one JSON object before ECS tasks start:

```json
{
  "DATABASE_URL": "postgres://...",
  "BETTER_AUTH_SECRET": "...",
  "STRIPE_SECRET_KEY": "...",
  "STRIPE_WEBHOOK_SECRET": "...",
  "GOOGLE_CLIENT_ID": "...",
  "GOOGLE_CLIENT_SECRET": "...",
  "RESEND_API_KEY": "...",
  "RESEND_FROM_EMAIL": "...",
  "REDIS_REST_URL": "...",
  "REDIS_REST_TOKEN": "...",
  "MALWARE_SCAN_URL": "https://approved-private-scanner/scan"
}
```

Do not pass secret values as Terraform variables: Terraform state is not an application secret store. The RDS master password is generated and rotated through the separate RDS-managed secret. Build `DATABASE_URL` from that value through an approved deployment process.

## Required follow-up

- Add a remote encrypted Terraform backend with state locking for the owning AWS account.
- Attach alert actions (SNS/PagerDuty) after an operational owner is selected.
- Add WAF, CloudTrail organization trails, GuardDuty, Security Hub, AWS Config, and centralized audit accounts at the AWS organization layer.
- Validate availability of every selected service in the approved region.
- Run the repository deployment drills after the first staging apply.
