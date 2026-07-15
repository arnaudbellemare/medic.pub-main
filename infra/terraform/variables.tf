variable "aws_region" {
  description = "AWS region for all workload and data resources."
  type        = string
  default     = "ca-central-1"
}

variable "environment" {
  type    = string
  default = "staging"
  validation {
    condition     = contains(["staging", "production"], var.environment)
    error_message = "environment must be staging or production."
  }
}

variable "certificate_arn" {
  description = "ACM certificate ARN for the public ALB HTTPS listener."
  type        = string
}

variable "web_image" {
  description = "Immutable web image URI including digest or tag."
  type        = string
}

variable "server_image" {
  description = "Immutable API/worker image URI including digest or tag."
  type        = string
}

variable "app_url" {
  type = string
}

variable "api_url" {
  type = string
}

variable "database_name" {
  type    = string
  default = "medicpub"
}

variable "database_username" {
  type    = string
  default = "medicpub_admin"
}

variable "database_instance_class" {
  type    = string
  default = "db.t4g.medium"
}

variable "deletion_protection" {
  type    = bool
  default = true
}
