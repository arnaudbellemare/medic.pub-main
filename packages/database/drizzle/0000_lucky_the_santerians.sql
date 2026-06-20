CREATE TYPE "public"."appointment_status" AS ENUM('SCHEDULED', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');--> statement-breakpoint
CREATE TYPE "public"."appointment_type" AS ENUM('ROUTINE_CHECKUP', 'FOLLOW_UP', 'EMERGENCY', 'CONSULTATION', 'PROCEDURE', 'VACCINATION', 'THERAPY', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."diagnosis_coding_system" AS ENUM('ICD-11', 'SNOMED CT');--> statement-breakpoint
CREATE TYPE "public"."doctor_specialty" AS ENUM('GENERAL_PRACTITIONER', 'PEDIATRICIAN', 'CARDIOLOGIST', 'DERMATOLOGIST', 'NEUROLOGIST', 'PSYCHIATRIST', 'GYNECOLOGIST', 'OPHTHALMOLOGIST', 'ORTHOPEDIST', 'DENTIST', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('INSURANCE', 'PRESCRIPTION', 'LAB_RESULT', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."access_source" AS ENUM('WEB_APP', 'MOBILE_APP', 'API', 'ADMIN_PANEL', 'EXTERNAL_SYSTEM');--> statement-breakpoint
CREATE TYPE "public"."history_action" AS ENUM('CREATE', 'READ', 'UPDATE', 'DELETE', 'EXPORT', 'PRINT', 'SHARE', 'LOGIN', 'LOGOUT', 'GRANT_ACCESS', 'REVOKE_ACCESS', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."history_resource_type" AS ENUM('PROFILE', 'DOCUMENT', 'DIAGNOSIS', 'APPOINTMENT', 'DOCTOR', 'MEMBER', 'INVITATION', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."diagnosis_severity" AS ENUM('MILD', 'MODERATE', 'SEVERE', 'LIFE_THREATENING');--> statement-breakpoint
CREATE TYPE "public"."diagnosis_status" AS ENUM('ACTIVE', 'CHRONIC', 'REMISSION', 'CURED', 'MANAGED', 'UNKNOWN');--> statement-breakpoint
CREATE TYPE "public"."access_level" AS ENUM('READ', 'WRITE', 'NONE');--> statement-breakpoint
CREATE TYPE "public"."relation_type" AS ENUM('OWNER', 'FAMILY', 'FRIEND', 'DOCTOR', 'OTHER');--> statement-breakpoint
CREATE TABLE "appointment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"doctorId" uuid,
	"title" varchar NOT NULL,
	"description" text,
	"location" varchar,
	"startDate" timestamp NOT NULL,
	"endDate" timestamp NOT NULL,
	"type" "appointment_type" DEFAULT 'ROUTINE_CHECKUP' NOT NULL,
	"status" "appointment_status" DEFAULT 'SCHEDULED' NOT NULL,
	"notes" text,
	"virtualMeetingLink" varchar,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean NOT NULL,
	"image" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	"stripe_customer_id" text,
	"role" text,
	"banned" boolean,
	"ban_reason" text,
	"ban_expires" timestamp,
	"selected_profile_id" text,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp,
	"updated_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "diagnosis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"codingSystem" "diagnosis_coding_system" DEFAULT 'ICD-11' NOT NULL,
	"codingSystemVersion" varchar DEFAULT '2025' NOT NULL,
	"code" varchar NOT NULL,
	"name" varchar NOT NULL,
	"description" text,
	"blockId" varchar,
	"parentCode" varchar,
	"depth" integer,
	"isResidual" boolean DEFAULT false,
	"isLeaf" boolean DEFAULT false,
	"chapter" varchar,
	"primaryLocation" boolean DEFAULT false,
	"classKind" varchar,
	"browserLink" varchar,
	"iCatLink" varchar,
	"sourceUri" varchar,
	"releaseUri" varchar,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "doctor" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"firstName" varchar NOT NULL,
	"lastName" varchar NOT NULL,
	"specialty" "doctor_specialty" DEFAULT 'OTHER',
	"practiceName" varchar,
	"address" varchar,
	"city" varchar,
	"state" varchar,
	"zipCode" varchar,
	"phoneNumber" varchar,
	"email" varchar,
	"licenseNumber" varchar,
	"acceptsInsurance" boolean DEFAULT true,
	"acceptedInsurances" text,
	"officeHours" text,
	"notes" text,
	"isPreferred" boolean DEFAULT false,
	"rating" integer,
	"website" varchar,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "document" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar NOT NULL,
	"path" varchar NOT NULL,
	"description" varchar DEFAULT '' NOT NULL,
	"type" "document_type" DEFAULT 'OTHER' NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	"profileId" uuid,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	"userId" text NOT NULL,
	"sessionId" text,
	"action" "history_action" DEFAULT 'OTHER' NOT NULL,
	"resourceType" "history_resource_type" DEFAULT 'OTHER' NOT NULL,
	"resourceId" uuid,
	"accessSource" "access_source" DEFAULT 'WEB_APP' NOT NULL,
	"profileId" uuid,
	"ip" varchar,
	"userAgent" varchar,
	"device" varchar,
	"browser" varchar,
	"os" varchar,
	"location" varchar,
	"description" text,
	"changes" jsonb,
	"success" boolean DEFAULT true NOT NULL,
	"failureReason" text,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"firstName" text NOT NULL,
	"lastName" text NOT NULL,
	"email" text NOT NULL,
	"dateOfBirth" text NOT NULL,
	"address" text NOT NULL,
	"phoneNumber" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"gender" text NOT NULL,
	"imagePath" text,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "profile_diagnosis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"diagnosisId" uuid NOT NULL,
	"severity" "diagnosis_severity" DEFAULT 'MILD',
	"status" "diagnosis_status" DEFAULT 'ACTIVE',
	"firstObserved" date,
	"lastOccurrence" date,
	"diagnosedBy" varchar,
	"personalSymptoms" text,
	"personalTriggers" text,
	"treatment" text,
	"notes" text,
	"isActive" boolean DEFAULT true,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "invitation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"accessGrantedAt" timestamp,
	"invitedBy" text NOT NULL,
	"invitedAt" timestamp DEFAULT now() NOT NULL,
	"token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"email" text NOT NULL,
	"documentAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"doctorAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"diagnosisAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"appointmentAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"profileAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"historyAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"memberAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"relationType" "relation_type" DEFAULT 'OWNER' NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "member" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profileId" uuid NOT NULL,
	"userId" text NOT NULL,
	"documentAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"doctorAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"diagnosisAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"appointmentAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"profileAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"historyAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"memberAccessLevel" "access_level" DEFAULT 'WRITE' NOT NULL,
	"invitationId" uuid,
	"relationType" "relation_type" DEFAULT 'OWNER' NOT NULL,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	"deletedAt" timestamp
);
--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_doctorId_doctor_id_fk" FOREIGN KEY ("doctorId") REFERENCES "public"."doctor"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor" ADD CONSTRAINT "doctor_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history" ADD CONSTRAINT "history_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history" ADD CONSTRAINT "history_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_diagnosis" ADD CONSTRAINT "profile_diagnosis_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_diagnosis" ADD CONSTRAINT "profile_diagnosis_diagnosisId_diagnosis_id_fk" FOREIGN KEY ("diagnosisId") REFERENCES "public"."diagnosis"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_invitedBy_user_id_fk" FOREIGN KEY ("invitedBy") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_profileId_profile_id_fk" FOREIGN KEY ("profileId") REFERENCES "public"."profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_invitationId_invitation_id_fk" FOREIGN KEY ("invitationId") REFERENCES "public"."invitation"("id") ON DELETE cascade ON UPDATE no action;