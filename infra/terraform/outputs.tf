output "load_balancer_dns_name" { value = aws_lb.main.dns_name }
output "runtime_secret_arn" { value = aws_secretsmanager_secret.runtime.arn }
output "rds_endpoint" { value = aws_db_instance.postgres.endpoint }
output "rds_master_secret_arn" { value = aws_db_instance.postgres.master_user_secret[0].secret_arn }
output "ecr_repositories" { value = { for key, repository in aws_ecr_repository.images : key => repository.repository_url } }
output "bucket_names" { value = { for key, bucket in aws_s3_bucket.data : key => bucket.bucket } }
