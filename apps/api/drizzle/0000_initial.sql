CREATE TYPE "public"."anaesthesia" AS ENUM('TOPICAL', 'LOCAL', 'GENERAL');--> statement-breakpoint
CREATE TYPE "public"."bed_category" AS ENUM('GENERAL', 'TWIN', 'PRIVATE', 'DELUXE');--> statement-breakpoint
CREATE TYPE "public"."bill_status" AS ENUM('DRAFT', 'SAVED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('PENDING', 'CONFIRMED', 'POSTPONED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."complaint_site" AS ENUM('RE', 'LE', 'BE', 'RE>LE', 'LE>RE', 'NA');--> statement-breakpoint
CREATE TYPE "public"."duration_unit" AS ENUM('D', 'W', 'M', 'Y');--> statement-breakpoint
CREATE TYPE "public"."eye" AS ENUM('RE', 'LE', 'BE');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('MALE', 'FEMALE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."history_type" AS ENUM('OCULAR', 'SYSTEMIC', 'FAMILY');--> statement-breakpoint
CREATE TYPE "public"."iop_method" AS ENUM('NCT', 'GAT', 'ICARE', 'SCHIOTZ', 'DIGITAL');--> statement-breakpoint
CREATE TYPE "public"."pay_mode" AS ENUM('CASH', 'UPI', 'CARD', 'BANK_TRANSFER');--> statement-breakpoint
CREATE TYPE "public"."queue_stage" AS ENUM('OPTOM', 'DOCTOR', 'COUNSELOR', 'BILLING', 'DONE');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('FRONT_OFFICE', 'OPTOMETRIST', 'DOCTOR', 'COUNSELOR', 'BILLING', 'ADMIN');--> statement-breakpoint
CREATE TYPE "public"."service_category" AS ENUM('CONSULTATION', 'INVESTIGATION', 'PROCEDURE', 'PACKAGE');--> statement-breakpoint
CREATE TYPE "public"."service_type" AS ENUM('OPD', 'IPD', 'ALL');--> statement-breakpoint
CREATE TYPE "public"."surgery_priority" AS ENUM('ROUTINE', 'URGENT');--> statement-breakpoint
CREATE TYPE "public"."vision_kind" AS ENUM('UNAIDED', 'PINHOLE', 'WITH_GLASSES', 'BCVA');--> statement-breakpoint
CREATE SEQUENCE "public"."uhid_sequence" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 100001 CACHE 1;--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity" text NOT NULL,
	"entity_id" uuid NOT NULL,
	"action" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"user_id" uuid NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "advance_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"patient_id" uuid NOT NULL,
	"amount_paise" bigint NOT NULL,
	"available_paise" bigint NOT NULL,
	"pay_mode" "pay_mode" NOT NULL,
	"reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "advance_receipts_number_unique" UNIQUE("number"),
	CONSTRAINT "advance_receipts_amount_positive" CHECK ("advance_receipts"."amount_paise" > 0),
	CONSTRAINT "advance_receipts_available_range" CHECK ("advance_receipts"."available_paise" between 0 and "advance_receipts"."amount_paise")
);
--> statement-breakpoint
CREATE TABLE "bill_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bill_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"service_code" text NOT NULL,
	"service_name" text NOT NULL,
	"eye" "eye",
	"quantity" integer DEFAULT 1 NOT NULL,
	"rate_paise" bigint NOT NULL,
	"max_discount_bps" integer NOT NULL,
	"discount_bps" integer DEFAULT 0 NOT NULL,
	"discount_paise" bigint DEFAULT 0 NOT NULL,
	"net_paise" bigint NOT NULL,
	"source_order_id" uuid,
	"source_booking_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "bill_lines_quantity_positive" CHECK ("bill_lines"."quantity" > 0),
	CONSTRAINT "bill_lines_discount_range" CHECK ("bill_lines"."discount_bps" between 0 and 10000),
	CONSTRAINT "bill_lines_net_matches" CHECK ("bill_lines"."net_paise" >= 0 and "bill_lines"."net_paise" = "bill_lines"."rate_paise" * "bill_lines"."quantity" - "bill_lines"."discount_paise")
);
--> statement-breakpoint
CREATE TABLE "bill_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bill_id" uuid NOT NULL,
	"pay_mode" "pay_mode" NOT NULL,
	"amount_paise" bigint NOT NULL,
	"reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "bill_payments_amount_positive" CHECK ("bill_payments"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "bills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text,
	"status" "bill_status" DEFAULT 'DRAFT' NOT NULL,
	"patient_id" uuid NOT NULL,
	"visit_id" uuid NOT NULL,
	"doctor_id" uuid NOT NULL,
	"bed_category" "bed_category" NOT NULL,
	"auto_adjust_advance" boolean DEFAULT false NOT NULL,
	"net_paise" bigint DEFAULT 0 NOT NULL,
	"adjusted_paise" bigint DEFAULT 0 NOT NULL,
	"payable_paise" bigint DEFAULT 0 NOT NULL,
	"saved_at" timestamp with time zone,
	"saved_by" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "bills_number_unique" UNIQUE("number"),
	CONSTRAINT "bills_number_when_saved" CHECK (("bills"."status" = 'DRAFT') = ("bills"."number" is null)),
	CONSTRAINT "bills_adjusted_range" CHECK ("bills"."adjusted_paise" between 0 and "bills"."net_paise"),
	CONSTRAINT "bills_payable_matches" CHECK ("bills"."payable_paise" = "bills"."net_paise" - "bills"."adjusted_paise")
);
--> statement-breakpoint
CREATE TABLE "receipt_adjustments" (
	"receipt_id" uuid NOT NULL,
	"bill_id" uuid NOT NULL,
	"amount_paise" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "receipt_adjustments_receipt_id_bill_id_pk" PRIMARY KEY("receipt_id","bill_id"),
	CONSTRAINT "receipt_adjustments_amount_positive" CHECK ("receipt_adjustments"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "series_counters" (
	"series" text NOT NULL,
	"financial_year" text NOT NULL,
	"last_value" integer NOT NULL,
	CONSTRAINT "series_counters_series_financial_year_pk" PRIMARY KEY("series","financial_year")
);
--> statement-breakpoint
CREATE TABLE "glass_prescriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"re_sph" numeric(6, 2),
	"re_cyl" numeric(6, 2),
	"re_axis" integer,
	"re_add" numeric(6, 2),
	"re_near_sph_override" numeric(6, 2),
	"re_near_cyl_override" numeric(6, 2),
	"re_near_axis_override" integer,
	"le_sph" numeric(6, 2),
	"le_cyl" numeric(6, 2),
	"le_axis" integer,
	"le_add" numeric(6, 2),
	"le_near_sph_override" numeric(6, 2),
	"le_near_cyl_override" numeric(6, 2),
	"le_near_axis_override" integer,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "glass_prescriptions_visitId_unique" UNIQUE("visit_id")
);
--> statement-breakpoint
CREATE TABLE "investigation_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"eye" "eye",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "iop_readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"measured_at" timestamp with time zone NOT NULL,
	"method" "iop_method" NOT NULL,
	"re" numeric(5, 1),
	"le" numeric(5, 1),
	"cct_re" integer,
	"cct_le" integer,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "surgery_advices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"package_service_id" uuid NOT NULL,
	"eye" "eye" NOT NULL,
	"priority" "surgery_priority" NOT NULL,
	"counselor_note" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "vision_readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"kind" "vision_kind" NOT NULL,
	"distance_re" text,
	"distance_le" text,
	"near_re" text,
	"near_le" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "vision_readings_unique" UNIQUE("visit_id","kind")
);
--> statement-breakpoint
CREATE TABLE "visit_complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"complaint_id" uuid NOT NULL,
	"site" "complaint_site",
	"duration_value" integer NOT NULL,
	"duration_unit" "duration_unit" NOT NULL,
	"start_date" date NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "visit_complaints_duration_not_negative" CHECK ("visit_complaints"."duration_value" >= 0)
);
--> statement-breakpoint
CREATE TABLE "visit_diagnoses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"diagnosis_id" uuid NOT NULL,
	"eye" "eye",
	"is_primary" boolean NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "visit_medicines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"medicine_id" uuid NOT NULL,
	"eye" "eye",
	"dose" text NOT NULL,
	"frequency" text NOT NULL,
	"days" integer NOT NULL,
	"allergy_override_reason" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "visit_medicines_days_positive" CHECK ("visit_medicines"."days" > 0)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"role" "role" NOT NULL,
	"password_hash" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"eye_related" boolean NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "diagnoses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"eye_related" boolean NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"icd_code" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "history_conditions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "history_type" NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "holidays" (
	"day" date PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medicine_salts" (
	"medicine_id" uuid NOT NULL,
	"salt_id" uuid NOT NULL,
	CONSTRAINT "medicine_salts_medicine_id_salt_id_pk" PRIMARY KEY("medicine_id","salt_id")
);
--> statement-breakpoint
CREATE TABLE "medicines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"eye_related" boolean NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"default_dose" text NOT NULL,
	"default_frequency" text NOT NULL,
	"default_days" integer NOT NULL,
	CONSTRAINT "medicines_default_days_positive" CHECK ("medicines"."default_days" > 0)
);
--> statement-breakpoint
CREATE TABLE "ot_slots" (
	"theatre" text NOT NULL,
	"start_time" time(0) NOT NULL,
	CONSTRAINT "ot_slots_theatre_start_time_pk" PRIMARY KEY("theatre","start_time")
);
--> statement-breakpoint
CREATE TABLE "rate_list_items" (
	"service_id" uuid NOT NULL,
	"bed_category" "bed_category" NOT NULL,
	"rate_paise" bigint NOT NULL,
	CONSTRAINT "rate_list_items_service_id_bed_category_pk" PRIMARY KEY("service_id","bed_category"),
	CONSTRAINT "rate_list_items_rate_not_negative" CHECK ("rate_list_items"."rate_paise" >= 0)
);
--> statement-breakpoint
CREATE TABLE "salts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"eye_related" boolean NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"code" text NOT NULL,
	"department" text NOT NULL,
	"category" "service_category" NOT NULL,
	"type" "service_type" NOT NULL,
	"rate_editable" boolean DEFAULT false NOT NULL,
	"max_discount_bps" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "services_max_discount_range" CHECK ("services"."max_discount_bps" between 0 and 10000)
);
--> statement-breakpoint
CREATE TABLE "patient_allergies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"salt_id" uuid NOT NULL,
	"reaction" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "patient_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"type" "history_type" NOT NULL,
	"condition" text NOT NULL,
	"relation" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "patient_history_family_relation" CHECK (("patient_history"."type" = 'FAMILY') = ("patient_history"."relation" is not null))
);
--> statement-breakpoint
CREATE TABLE "patients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"uhid" text DEFAULT nextval('uhid_sequence')::text NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"gender" "gender" NOT NULL,
	"date_of_birth" date NOT NULL,
	"is_birth_date_estimated" boolean DEFAULT false NOT NULL,
	"mobile" text NOT NULL,
	"no_known_drug_allergies" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "patients_uhid_unique" UNIQUE("uhid"),
	CONSTRAINT "patients_mobile_format" CHECK ("patients"."mobile" ~ '^[0-9]{10}$')
);
--> statement-breakpoint
CREATE TABLE "visit_stage_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" uuid NOT NULL,
	"stage" "queue_stage" NOT NULL,
	"entered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"entered_by" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"doctor_id" uuid NOT NULL,
	"visit_date" date NOT NULL,
	"stage" "queue_stage" DEFAULT 'OPTOM' NOT NULL,
	"signed_at" timestamp with time zone,
	"signed_by" uuid,
	"review_value" integer,
	"review_unit" "duration_unit",
	"review_date" date,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "visits_patient_day_unique" UNIQUE("patient_id","visit_date"),
	CONSTRAINT "visits_signed_matches_stage" CHECK (("visits"."stage" in ('OPTOM', 'DOCTOR')) = ("visits"."signed_at" is null)),
	CONSTRAINT "visits_signature_complete" CHECK (("visits"."signed_at" is null) = ("visits"."signed_by" is null))
);
--> statement-breakpoint
CREATE TABLE "booking_services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"eye" "eye",
	"discount_bps" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "booking_services_unique" UNIQUE("booking_id","service_id")
);
--> statement-breakpoint
CREATE TABLE "surgery_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"advice_id" uuid NOT NULL,
	"package_service_id" uuid NOT NULL,
	"status" "booking_status" NOT NULL,
	"surgeon_id" uuid,
	"surgery_date" date,
	"theatre" text,
	"slot_start" time(0),
	"operation_type" text,
	"anaesthesia" "anaesthesia",
	"eye" "eye" NOT NULL,
	"bed_category" "bed_category",
	"payor" text,
	"discount_bps" integer DEFAULT 0 NOT NULL,
	"follow_up_date" date,
	"status_reason" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "surgery_bookings_confirmed_complete" CHECK ("surgery_bookings"."status" <> 'CONFIRMED' or num_nulls("surgery_bookings"."surgeon_id", "surgery_bookings"."surgery_date", "surgery_bookings"."theatre", "surgery_bookings"."slot_start", "surgery_bookings"."operation_type", "surgery_bookings"."anaesthesia", "surgery_bookings"."bed_category", "surgery_bookings"."payor") = 0),
	CONSTRAINT "surgery_bookings_pending_follow_up" CHECK ("surgery_bookings"."status" <> 'PENDING' or "surgery_bookings"."follow_up_date" is not null),
	CONSTRAINT "surgery_bookings_reason_given" CHECK ("surgery_bookings"."status" not in ('POSTPONED', 'CANCELLED') or "surgery_bookings"."status_reason" is not null),
	CONSTRAINT "surgery_bookings_discount_range" CHECK ("surgery_bookings"."discount_bps" between 0 and 10000)
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "advance_receipts" ADD CONSTRAINT "advance_receipts_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "advance_receipts" ADD CONSTRAINT "advance_receipts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "advance_receipts" ADD CONSTRAINT "advance_receipts_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_lines" ADD CONSTRAINT "bill_lines_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_lines" ADD CONSTRAINT "bill_lines_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_lines" ADD CONSTRAINT "bill_lines_source_order_id_investigation_orders_id_fk" FOREIGN KEY ("source_order_id") REFERENCES "public"."investigation_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_lines" ADD CONSTRAINT "bill_lines_source_booking_id_surgery_bookings_id_fk" FOREIGN KEY ("source_booking_id") REFERENCES "public"."surgery_bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_lines" ADD CONSTRAINT "bill_lines_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_lines" ADD CONSTRAINT "bill_lines_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_doctor_id_users_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_saved_by_users_id_fk" FOREIGN KEY ("saved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_adjustments" ADD CONSTRAINT "receipt_adjustments_receipt_id_advance_receipts_id_fk" FOREIGN KEY ("receipt_id") REFERENCES "public"."advance_receipts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_adjustments" ADD CONSTRAINT "receipt_adjustments_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "glass_prescriptions" ADD CONSTRAINT "glass_prescriptions_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "glass_prescriptions" ADD CONSTRAINT "glass_prescriptions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "glass_prescriptions" ADD CONSTRAINT "glass_prescriptions_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "investigation_orders" ADD CONSTRAINT "investigation_orders_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "investigation_orders" ADD CONSTRAINT "investigation_orders_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "investigation_orders" ADD CONSTRAINT "investigation_orders_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "investigation_orders" ADD CONSTRAINT "investigation_orders_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iop_readings" ADD CONSTRAINT "iop_readings_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iop_readings" ADD CONSTRAINT "iop_readings_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "iop_readings" ADD CONSTRAINT "iop_readings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_advices" ADD CONSTRAINT "surgery_advices_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_advices" ADD CONSTRAINT "surgery_advices_package_service_id_services_id_fk" FOREIGN KEY ("package_service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_advices" ADD CONSTRAINT "surgery_advices_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_advices" ADD CONSTRAINT "surgery_advices_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vision_readings" ADD CONSTRAINT "vision_readings_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vision_readings" ADD CONSTRAINT "vision_readings_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vision_readings" ADD CONSTRAINT "vision_readings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_complaints" ADD CONSTRAINT "visit_complaints_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_complaints" ADD CONSTRAINT "visit_complaints_complaint_id_complaints_id_fk" FOREIGN KEY ("complaint_id") REFERENCES "public"."complaints"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_complaints" ADD CONSTRAINT "visit_complaints_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_complaints" ADD CONSTRAINT "visit_complaints_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_diagnoses" ADD CONSTRAINT "visit_diagnoses_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_diagnoses" ADD CONSTRAINT "visit_diagnoses_diagnosis_id_diagnoses_id_fk" FOREIGN KEY ("diagnosis_id") REFERENCES "public"."diagnoses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_diagnoses" ADD CONSTRAINT "visit_diagnoses_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_diagnoses" ADD CONSTRAINT "visit_diagnoses_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_medicines" ADD CONSTRAINT "visit_medicines_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_medicines" ADD CONSTRAINT "visit_medicines_medicine_id_medicines_id_fk" FOREIGN KEY ("medicine_id") REFERENCES "public"."medicines"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_medicines" ADD CONSTRAINT "visit_medicines_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_medicines" ADD CONSTRAINT "visit_medicines_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medicine_salts" ADD CONSTRAINT "medicine_salts_medicine_id_medicines_id_fk" FOREIGN KEY ("medicine_id") REFERENCES "public"."medicines"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medicine_salts" ADD CONSTRAINT "medicine_salts_salt_id_salts_id_fk" FOREIGN KEY ("salt_id") REFERENCES "public"."salts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rate_list_items" ADD CONSTRAINT "rate_list_items_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_allergies" ADD CONSTRAINT "patient_allergies_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_allergies" ADD CONSTRAINT "patient_allergies_salt_id_salts_id_fk" FOREIGN KEY ("salt_id") REFERENCES "public"."salts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_allergies" ADD CONSTRAINT "patient_allergies_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_allergies" ADD CONSTRAINT "patient_allergies_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_history" ADD CONSTRAINT "patient_history_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_history" ADD CONSTRAINT "patient_history_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_history" ADD CONSTRAINT "patient_history_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patients" ADD CONSTRAINT "patients_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patients" ADD CONSTRAINT "patients_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_stage_events" ADD CONSTRAINT "visit_stage_events_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_stage_events" ADD CONSTRAINT "visit_stage_events_entered_by_users_id_fk" FOREIGN KEY ("entered_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_doctor_id_users_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_signed_by_users_id_fk" FOREIGN KEY ("signed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_services" ADD CONSTRAINT "booking_services_booking_id_surgery_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."surgery_bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_services" ADD CONSTRAINT "booking_services_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_bookings" ADD CONSTRAINT "surgery_bookings_advice_id_surgery_advices_id_fk" FOREIGN KEY ("advice_id") REFERENCES "public"."surgery_advices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_bookings" ADD CONSTRAINT "surgery_bookings_package_service_id_services_id_fk" FOREIGN KEY ("package_service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_bookings" ADD CONSTRAINT "surgery_bookings_surgeon_id_users_id_fk" FOREIGN KEY ("surgeon_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_bookings" ADD CONSTRAINT "surgery_bookings_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_bookings" ADD CONSTRAINT "surgery_bookings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surgery_bookings" ADD CONSTRAINT "surgery_bookings_slot_fk" FOREIGN KEY ("theatre","slot_start") REFERENCES "public"."ot_slots"("theatre","start_time") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_entity_index" ON "audit_logs" USING btree ("entity","entity_id","at");--> statement-breakpoint
CREATE INDEX "advance_receipts_patient_index" ON "advance_receipts" USING btree ("patient_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bill_lines_service_unique" ON "bill_lines" USING btree ("bill_id","service_id") WHERE "bill_lines"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "bill_lines_order_unique" ON "bill_lines" USING btree ("source_order_id") WHERE "bill_lines"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "bill_lines_booking_unique" ON "bill_lines" USING btree ("source_booking_id","service_id") WHERE "bill_lines"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "bill_payments_bill_index" ON "bill_payments" USING btree ("bill_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bill_payments_single_card" ON "bill_payments" USING btree ("bill_id") WHERE "bill_payments"."pay_mode" = 'CARD' and "bill_payments"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "bills_visit_index" ON "bills" USING btree ("visit_id");--> statement-breakpoint
CREATE INDEX "bills_patient_index" ON "bills" USING btree ("patient_id");--> statement-breakpoint
CREATE UNIQUE INDEX "investigation_orders_unique" ON "investigation_orders" USING btree ("visit_id","service_id") WHERE "investigation_orders"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "surgery_advices_visit_unique" ON "surgery_advices" USING btree ("visit_id") WHERE "surgery_advices"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "visit_complaints_unique" ON "visit_complaints" USING btree ("visit_id","complaint_id") WHERE "visit_complaints"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "visit_diagnoses_unique" ON "visit_diagnoses" USING btree ("visit_id","diagnosis_id") WHERE "visit_diagnoses"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "visit_diagnoses_primary_unique" ON "visit_diagnoses" USING btree ("visit_id") WHERE "visit_diagnoses"."is_primary" and "visit_diagnoses"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "visit_medicines_unique" ON "visit_medicines" USING btree ("visit_id","medicine_id") WHERE "visit_medicines"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "complaints_name_unique" ON "complaints" USING btree (lower(regexp_replace("name", '\s', '', 'g')));--> statement-breakpoint
CREATE UNIQUE INDEX "diagnoses_name_unique" ON "diagnoses" USING btree (lower(regexp_replace("name", '\s', '', 'g')));--> statement-breakpoint
CREATE UNIQUE INDEX "diagnoses_icd_code_unique" ON "diagnoses" USING btree (lower(regexp_replace("icd_code", '\s', '', 'g')));--> statement-breakpoint
CREATE UNIQUE INDEX "history_conditions_unique" ON "history_conditions" USING btree ("type",lower(regexp_replace("name", '\s', '', 'g')));--> statement-breakpoint
CREATE UNIQUE INDEX "medicines_name_unique" ON "medicines" USING btree (lower(regexp_replace("name", '\s', '', 'g')));--> statement-breakpoint
CREATE UNIQUE INDEX "salts_name_unique" ON "salts" USING btree (lower(regexp_replace("name", '\s', '', 'g')));--> statement-breakpoint
CREATE UNIQUE INDEX "services_code_unique" ON "services" USING btree (lower(regexp_replace("code", '\s', '', 'g')));--> statement-breakpoint
CREATE UNIQUE INDEX "services_name_unique" ON "services" USING btree (lower(regexp_replace("name", '\s', '', 'g')));--> statement-breakpoint
CREATE UNIQUE INDEX "patient_allergies_unique" ON "patient_allergies" USING btree ("patient_id","salt_id") WHERE "patient_allergies"."deleted_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "patient_history_unique" ON "patient_history" USING btree ("patient_id","type",lower(regexp_replace("condition", '\s', '', 'g')),coalesce("relation", '')) WHERE "patient_history"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "patients_mobile_index" ON "patients" USING btree ("mobile");--> statement-breakpoint
CREATE INDEX "visit_stage_events_visit_index" ON "visit_stage_events" USING btree ("visit_id","entered_at");--> statement-breakpoint
CREATE INDEX "visits_queue_index" ON "visits" USING btree ("visit_date","stage");--> statement-breakpoint
CREATE UNIQUE INDEX "surgery_bookings_slot_unique" ON "surgery_bookings" USING btree ("theatre","surgery_date","slot_start") WHERE "surgery_bookings"."status" = 'CONFIRMED';--> statement-breakpoint
CREATE UNIQUE INDEX "surgery_bookings_live_advice_unique" ON "surgery_bookings" USING btree ("advice_id") WHERE "surgery_bookings"."status" <> 'CANCELLED';