#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8ee9bc59b179ceb674593461a645ba689d4a66b20eb875cd2eacb4cab834406d/contract';
import endContract from '../../snapshots/8ee9bc59b179ceb674593461a645ba689d4a66b20eb875cd2eacb4cab834406d/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  rawSql,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'gym_settings',
        columns: [
          col('allow_shared_whatsapp_numbers', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('archived_member_access_scope', 'character varying(35)', {
            notNull: true,
            default: lit('OWNER_ONLY'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 35 } },
          }),
          col('custom_measurement_fields', 'jsonb', {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('default_recovery_hours', 'int4', {
            notNull: true,
            default: lit(48),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('gym_name', 'character varying(150)', {
            notNull: true,
            default: lit('Gym'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('message_content_retention_days', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('meta_graph_api_version', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('singleton_key', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('timezone', 'character varying(64)', {
            notNull: true,
            default: lit('Asia/Kolkata'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 64 } },
          }),
          col('trainer_member_scope', 'character varying(30)', {
            notNull: true,
            default: lit('ASSIGNED_ONLY'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('unknown_number_policy', 'character varying(30)', {
            notNull: true,
            default: lit('AUTO_REPLY_CONTACT_DESK'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('unknown_sender_retention_days', 'int4', {
            notNull: true,
            default: lit(30),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updated_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('updated_by_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('waba_access_token_enc', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('waba_app_secret_enc', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('waba_business_account_id', 'character varying(64)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 64 } },
          }),
          col('waba_phone_number_id', 'character varying(64)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 64 } },
          }),
          col('webhook_raw_payload_retention_days', 'int4', {
            notNull: true,
            default: lit(30),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('whatsapp_daily_send_time', 'time', {
            notNull: true,
            default: lit('06:00:00'),
            codecRef: { codecId: 'pg/time-string@1' },
          }),
          col('whatsapp_language_mode', 'character varying(20)', {
            notNull: true,
            default: lit('MIXED'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('whatsapp_reply_mode', 'character varying(30)', {
            notNull: true,
            default: lit('GUIDED_INTERACTIVE'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_gym_settings_archived_member_access_scope_8337ff75',
            sql`archived_member_access_scope IN ('OWNER_ONLY', 'OWNER_AND_PERMITTED_TRAINERS')`,
          ),
          checkExpression(
            'chk_gym_settings_message_retention_days_7688ff68',
            sql`message_content_retention_days IS NULL OR message_content_retention_days > 0`,
          ),
          checkExpression('chk_gym_settings_singleton_key_f555495e', sql`singleton_key = TRUE`),
          checkExpression(
            'chk_gym_settings_trainer_member_scope_e875268b',
            sql`trainer_member_scope IN ('ASSIGNED_ONLY', 'ALL_MEMBERS')`,
          ),
          checkExpression(
            'chk_gym_settings_unknown_sender_retention_days_0be964cd',
            sql`unknown_sender_retention_days > 0`,
          ),
          checkExpression(
            'chk_gym_settings_webhook_retention_days_0c139b57',
            sql`webhook_raw_payload_retention_days > 0`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'member_consents',
        columns: [
          col('consent_source', 'character varying(30)', {
            notNull: true,
            default: lit('TRAINER_RECORDED'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('consent_type', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('granted_at', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_granted', 'bool', {
            notNull: true,
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('member_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('preferred_send_time', 'time', { codecRef: { codecId: 'pg/time-string@1' } }),
          col('recorded_by_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('revoked_at', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_member_consents_consent_source_efef43ca',
            sql`consent_source IN ('TRAINER_RECORDED', 'WHATSAPP_OPT_IN', 'WHATSAPP_OPT_OUT', 'REACTIVATION_RECONFIRMED')`,
          ),
          checkExpression(
            'chk_member_consents_consent_type_dfb5d5a6',
            sql`consent_type IN ('WHATSAPP_MESSAGING', 'PROGRESS_PHOTOS', 'HEALTH_DATA')`,
          ),
          checkExpression(
            'chk_member_consents_timestamps_0d45b3ac',
            sql`(is_granted = TRUE AND granted_at IS NOT NULL AND revoked_at IS NULL) OR (is_granted = FALSE AND revoked_at IS NOT NULL)`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'member_goals',
        columns: [
          col('change_reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('changed_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('effective_from', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('effective_to', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('fitness_goal', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_current', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('member_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_member_goals_fitness_goal_116a0db1',
            sql`fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'member_health_records',
        columns: [
          col('allergies', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('dietary_restrictions', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('has_blood_pressure_issue', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('has_diabetes', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('health_restrictions', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('member_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('other_health_conditions', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('recorded_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('trainer_observations', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'members',
        columns: [
          col('active_fitness_goal', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('age_years', 'int2', { codecRef: { codecId: 'pg/int2@1' } }),
          col('archived_at', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('assigned_trainer_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('created_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('date_of_birth', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('deletion_scheduled_at', 'timestamptz', {
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('deletion_status', 'character varying(25)', {
            notNull: true,
            default: lit('NOT_SCHEDULED'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 25 } },
          }),
          col('discontinued_at', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('fitness_level', 'character varying(20)', {
            notNull: true,
            default: lit('BEGINNER'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('food_preference', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('full_name', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('height_cm', 'numeric(5,2)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 5, scale: 2 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('initial_weight_kg', 'numeric(5,2)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 5, scale: 2 } },
          }),
          col('joining_date', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('member_code', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('membership_status', 'character varying(20)', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('paused_at', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('retention_period_days', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('retention_policy_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('subscription_end_date', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('subscription_start_date', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('updated_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('whatsapp_member_pin_hash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('whatsapp_number_e164', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_members_active_fitness_goal_3a15f283',
            sql`active_fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN')`,
          ),
          checkExpression('chk_members_age_years_32647565', sql`age_years > 0 AND age_years < 120`),
          checkExpression(
            'chk_members_deletion_lifecycle_8c09960d',
            sql`(membership_status IN ('ACTIVE', 'INACTIVE') AND deletion_status = 'NOT_SCHEDULED' AND deletion_scheduled_at IS NULL) OR membership_status = 'ARCHIVED'`,
          ),
          checkExpression(
            'chk_members_deletion_status_987cf6f9',
            sql`deletion_status IN ('NOT_SCHEDULED', 'PENDING', 'HOLD_APPLIED', 'PROCESSING', 'FAILED')`,
          ),
          checkExpression(
            'chk_members_fitness_level_ea2b848c',
            sql`fitness_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')`,
          ),
          checkExpression(
            'chk_members_food_preference_b338c7db',
            sql`food_preference IN ('VEG', 'NON_VEG')`,
          ),
          checkExpression(
            'chk_members_membership_status_69c9423a',
            sql`membership_status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED')`,
          ),
          checkExpression(
            'chk_members_retention_period_days_365383cf',
            sql`retention_period_days >= 0`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'retention_policies',
        columns: [
          col('advance_notice_days_before', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('advance_notice_enabled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('advance_notice_max_sends', 'int2', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int2@1' },
          }),
          col('approval_status', 'character varying(25)', {
            notNull: true,
            default: lit('PENDING_APPROVAL'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 25 } },
          }),
          col('audit_log_retention_days', 'int4', {
            notNull: true,
            default: lit(365),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('countdown_anchor', 'character varying(30)', {
            notNull: true,
            default: lit('DISCONTINUED_AT'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('effective_date', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('extension_allowed', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('external_reconciliation_ttl_days', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_current', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('max_backup_retention_days', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('policy_name', 'character varying(120)', {
            notNull: true,
            default: lit('Standard Member Data Retention Policy'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('reconciliation_safety_margin_days', 'int4', {
            notNull: true,
            default: lit(7),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('retention_duration_days', 'int4', {
            notNull: true,
            default: lit(90),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updated_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('updated_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_retention_policies_advance_notice_days_c9e946b8',
            sql`advance_notice_days_before IS NULL OR advance_notice_days_before > 0`,
          ),
          checkExpression(
            'chk_retention_policies_approval_status_43874c49',
            sql`approval_status IN ('PROPOSED', 'PENDING_APPROVAL', 'APPROVED', 'SUPERSEDED')`,
          ),
          checkExpression(
            'chk_retention_policies_audit_log_days_64ed8964',
            sql`audit_log_retention_days > 0`,
          ),
          checkExpression(
            'chk_retention_policies_countdown_anchor_e9387bd0',
            sql`countdown_anchor IN ('SUBSCRIPTION_END_DATE', 'DISCONTINUED_AT')`,
          ),
          checkExpression(
            'chk_retention_policies_duration_days_1e315705',
            sql`retention_duration_days >= 0`,
          ),
          checkExpression(
            'chk_retention_policies_external_ttl_days_3e744eb6',
            sql`external_reconciliation_ttl_days IS NULL OR (max_backup_retention_days IS NOT NULL AND external_reconciliation_ttl_days >= max_backup_retention_days + reconciliation_safety_margin_days)`,
          ),
          checkExpression(
            'chk_retention_policies_max_backup_days_3667b350',
            sql`max_backup_retention_days IS NULL OR max_backup_retention_days > 0`,
          ),
          checkExpression(
            'chk_retention_policies_safety_margin_days_46c21d91',
            sql`reconciliation_safety_margin_days >= 1`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'trainers',
        columns: [
          col('can_approve_reports', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('can_manage_exercises', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('can_manage_templates', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('specialisation', 'character varying(120)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('updated_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_sessions',
        columns: [
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('expires_at', 'timestamptz', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('refresh_token_hash', 'character varying(128)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 128 } },
          }),
          col('revoke_reason', 'character varying(40)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('revoked_at', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('token_family_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('user_agent', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'users',
        columns: [
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('email', 'character varying(180)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 180 } },
          }),
          col('full_name', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('last_login_at', 'timestamptz', { codecRef: { codecId: 'pg/timestamptz-date@1' } }),
          col('password_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('phone_e164', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('role', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('updated_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('chk_users_role_05b66894', sql`role IN ('OWNER', 'TRAINER')`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'gym_settings',
        constraint: 'gym_settings_singleton_key_key',
        columns: ['singleton_key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'member_health_records',
        constraint: 'member_health_records_member_id_key',
        columns: ['member_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'members',
        constraint: 'members_member_code_key',
        columns: ['member_code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'members',
        constraint: 'members_whatsapp_number_e164_key',
        columns: ['whatsapp_number_e164'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'trainers',
        constraint: 'trainers_user_id_key',
        columns: ['user_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user_sessions',
        constraint: 'user_sessions_refresh_token_hash_key',
        columns: ['refresh_token_hash'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'users',
        constraint: 'users_email_key',
        columns: ['email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'users',
        constraint: 'users_phone_e164_key',
        columns: ['phone_e164'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'gym_settings',
        index: 'gym_settings_updated_by_user_id_idx_dcfe4374',
        columns: ['updated_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_consents',
        index: 'member_consents_latest_lookup_idx',
        columns: [
          'member_id',
          'consent_type',
          { name: 'created_at', direction: 'desc' },
          { name: 'id', direction: 'desc' },
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_consents',
        index: 'member_consents_member_id_idx_10d5a0e2',
        columns: ['member_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_consents',
        index: 'member_consents_recorded_by_user_id_idx_660e4f74',
        columns: ['recorded_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_goals',
        index: 'member_goals_changed_by_user_id_idx_01d65e87',
        columns: ['changed_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_goals',
        index: 'member_goals_member_id_idx_10d5a0e2',
        columns: ['member_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_goals',
        index: 'member_goals_one_current_per_member_idx_74d478ad',
        columns: ['member_id'],
        extras: { where: sql`is_current = TRUE`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_health_records',
        index: 'member_health_records_recorded_by_user_id_idx_660e4f74',
        columns: ['recorded_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'members',
        index: 'members_archived_deletion_scheduled_at_idx_0d7345d5',
        columns: ['deletion_scheduled_at'],
        extras: { where: sql`membership_status = 'ARCHIVED'` },
      }),
      this.createIndex({
        schema: 'public',
        table: 'members',
        index: 'members_assigned_trainer_id_idx_29f5558d',
        columns: ['assigned_trainer_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'members',
        index: 'members_created_by_user_id_idx_764eade2',
        columns: ['created_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'members',
        index: 'members_membership_status_assigned_trainer_id_idx',
        columns: ['membership_status', 'assigned_trainer_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'members',
        index: 'members_retention_policy_id_idx_2b39b416',
        columns: ['retention_policy_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'retention_policies',
        index: 'retention_policies_one_current_idx_e77f80a7',
        columns: ['is_current'],
        extras: { where: sql`is_current = TRUE`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'retention_policies',
        index: 'retention_policies_updated_by_user_id_idx_dcfe4374',
        columns: ['updated_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_sessions',
        index: 'user_sessions_token_family_id_idx',
        columns: ['token_family_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_sessions',
        index: 'user_sessions_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_sessions',
        index: 'user_sessions_user_id_revoked_at_idx',
        columns: ['user_id', 'revoked_at'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'gym_settings',
        foreignKey: {
          name: 'gym_settings_updated_by_user_id_fkey',
          columns: ['updated_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_consents',
        foreignKey: {
          name: 'member_consents_member_id_fkey',
          columns: ['member_id'],
          references: { schema: 'public', table: 'members', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_consents',
        foreignKey: {
          name: 'member_consents_recorded_by_user_id_fkey',
          columns: ['recorded_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_goals',
        foreignKey: {
          name: 'member_goals_changed_by_user_id_fkey',
          columns: ['changed_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_goals',
        foreignKey: {
          name: 'member_goals_member_id_fkey',
          columns: ['member_id'],
          references: { schema: 'public', table: 'members', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_health_records',
        foreignKey: {
          name: 'member_health_records_recorded_by_user_id_fkey',
          columns: ['recorded_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_health_records',
        foreignKey: {
          name: 'member_health_records_member_id_fkey',
          columns: ['member_id'],
          references: { schema: 'public', table: 'members', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'members',
        foreignKey: {
          name: 'members_assigned_trainer_id_fkey',
          columns: ['assigned_trainer_id'],
          references: { schema: 'public', table: 'trainers', columns: ['user_id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'members',
        foreignKey: {
          name: 'members_created_by_user_id_fkey',
          columns: ['created_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'members',
        foreignKey: {
          name: 'members_retention_policy_id_fkey',
          columns: ['retention_policy_id'],
          references: { schema: 'public', table: 'retention_policies', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'retention_policies',
        foreignKey: {
          name: 'retention_policies_updated_by_user_id_fkey',
          columns: ['updated_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'trainers',
        foreignKey: {
          name: 'trainers_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_sessions',
        foreignKey: {
          name: 'user_sessions_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      // NOTE: gym_dev is a development/migration-owner account only and must NOT be used as the
      // production Express runtime database role. Production runtime must use a separate
      // least-privilege role (e.g. gym_app_runtime) with no DDL/CREATEROLE/SUPERUSER privileges
      // and only SELECT, INSERT on public.member_consents.
      rawSql({
        id: 'rawSql.function.enforce_trainer_user_role',
        label: 'Create trigger function "enforce_trainer_user_role" on "public"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'enforce_trainer_user_role',
          },
        },
        precheck: [
          {
            description: 'ensure function "enforce_trainer_user_role" does not exist',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
            params: ['public', 'enforce_trainer_user_role', 'f'],
            expectation: {
              expects: 'absent',
              object: 'function "public"."enforce_trainer_user_role"',
            },
          },
        ],
        execute: [
          {
            description: 'create function "public"."enforce_trainer_user_role"()',
            sql: [
              'CREATE OR REPLACE FUNCTION "public"."enforce_trainer_user_role"()',
              'RETURNS trigger',
              'LANGUAGE plpgsql',
              'SET search_path = pg_catalog, public',
              'AS $$',
              'DECLARE',
              '  v_role varchar(20);',
              'BEGIN',
              '  -- FOR SHARE blocks concurrent UPDATE/DELETE on the referenced users row until commit',
              '  SELECT u."role"',
              '    INTO v_role',
              '    FROM "public"."users" AS u',
              '   WHERE u."id" = NEW."user_id"',
              '     FOR SHARE;',
              '',
              '  IF NOT FOUND OR v_role IS DISTINCT FROM \'TRAINER\' THEN',
              '    RAISE EXCEPTION \'Trainer profile user_id % must reference a user with role TRAINER\', NEW."user_id"',
              '      USING ERRCODE = \'check_violation\';',
              '  END IF;',
              '',
              '  RETURN NEW;',
              'END;',
              '$$',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify function "enforce_trainer_user_role" exists',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
            params: ['public', 'enforce_trainer_user_role', 'f'],
            expectation: {
              expects: 'present',
              object: 'function "public"."enforce_trainer_user_role"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.trigger.trainers.trg_trainers_enforce_user_role',
        label: 'Create trigger "trg_trainers_enforce_user_role" on "trainers"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'trg_trainers_enforce_user_role',
            table: 'trainers',
          },
        },
        precheck: [
          {
            description: 'ensure trigger "trg_trainers_enforce_user_role" does not exist on "trainers"',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."trainers"', 'trg_trainers_enforce_user_role'],
            expectation: {
              expects: 'absent',
              object: 'trigger "trg_trainers_enforce_user_role" on "trainers"',
            },
          },
        ],
        execute: [
          {
            description: 'create trigger "trg_trainers_enforce_user_role" on "public"."trainers"',
            sql: [
              'CREATE TRIGGER "trg_trainers_enforce_user_role"',
              'BEFORE INSERT OR UPDATE OF "user_id" ON "public"."trainers"',
              'FOR EACH ROW',
              'EXECUTE FUNCTION "public"."enforce_trainer_user_role"()',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify trigger "trg_trainers_enforce_user_role" exists on "trainers"',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."trainers"', 'trg_trainers_enforce_user_role'],
            expectation: {
              expects: 'present',
              object: 'trigger "trg_trainers_enforce_user_role" on "trainers"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.function.prevent_trainer_user_role_downgrade',
        label: 'Create trigger function "prevent_trainer_user_role_downgrade" on "public"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'prevent_trainer_user_role_downgrade',
          },
        },
        precheck: [
          {
            description: 'ensure function "prevent_trainer_user_role_downgrade" does not exist',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
            params: ['public', 'prevent_trainer_user_role_downgrade', 'f'],
            expectation: {
              expects: 'absent',
              object: 'function "public"."prevent_trainer_user_role_downgrade"',
            },
          },
        ],
        execute: [
          {
            description: 'create function "public"."prevent_trainer_user_role_downgrade"()',
            sql: [
              'CREATE OR REPLACE FUNCTION "public"."prevent_trainer_user_role_downgrade"()',
              'RETURNS trigger',
              'LANGUAGE plpgsql',
              'SET search_path = pg_catalog, public',
              'AS $$',
              'BEGIN',
              '  IF OLD."role" = \'TRAINER\' AND NEW."role" IS DISTINCT FROM \'TRAINER\' THEN',
              '    IF EXISTS (SELECT 1 FROM "public"."trainers" AS t WHERE t."user_id" = NEW."id") THEN',
              '      RAISE EXCEPTION \'Cannot change role of user % from TRAINER while a trainers profile references it\', NEW."id"',
              '        USING ERRCODE = \'integrity_constraint_violation\';',
              '    END IF;',
              '  END IF;',
              '',
              '  RETURN NEW;',
              'END;',
              '$$',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify function "prevent_trainer_user_role_downgrade" exists',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
            params: ['public', 'prevent_trainer_user_role_downgrade', 'f'],
            expectation: {
              expects: 'present',
              object: 'function "public"."prevent_trainer_user_role_downgrade"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.trigger.users.trg_users_prevent_trainer_role_change',
        label: 'Create trigger "trg_users_prevent_trainer_role_change" on "users"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'trg_users_prevent_trainer_role_change',
            table: 'users',
          },
        },
        precheck: [
          {
            description: 'ensure trigger "trg_users_prevent_trainer_role_change" does not exist on "users"',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."users"', 'trg_users_prevent_trainer_role_change'],
            expectation: {
              expects: 'absent',
              object: 'trigger "trg_users_prevent_trainer_role_change" on "users"',
            },
          },
        ],
        execute: [
          {
            description: 'create AFTER UPDATE trigger "trg_users_prevent_trainer_role_change" on "public"."users"',
            sql: [
              '-- AFTER UPDATE runs after the users row lock is held, pairing with FOR SHARE in trainers/members triggers',
              'CREATE TRIGGER "trg_users_prevent_trainer_role_change"',
              'AFTER UPDATE OF "role" ON "public"."users"',
              'FOR EACH ROW',
              'EXECUTE FUNCTION "public"."prevent_trainer_user_role_downgrade"()',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify trigger "trg_users_prevent_trainer_role_change" exists on "users"',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."users"', 'trg_users_prevent_trainer_role_change'],
            expectation: {
              expects: 'present',
              object: 'trigger "trg_users_prevent_trainer_role_change" on "users"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.function.enforce_member_assigned_trainer_active',
        label: 'Create trigger function "enforce_member_assigned_trainer_active" on "public"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'enforce_member_assigned_trainer_active',
          },
        },
        precheck: [
          {
            description: 'ensure function "enforce_member_assigned_trainer_active" does not exist',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
            params: ['public', 'enforce_member_assigned_trainer_active', 'f'],
            expectation: {
              expects: 'absent',
              object: 'function "public"."enforce_member_assigned_trainer_active"',
            },
          },
        ],
        execute: [
          {
            description: 'create function "public"."enforce_member_assigned_trainer_active"()',
            sql: [
              'CREATE OR REPLACE FUNCTION "public"."enforce_member_assigned_trainer_active"()',
              'RETURNS trigger',
              'LANGUAGE plpgsql',
              'SET search_path = pg_catalog, public',
              'AS $$',
              'DECLARE',
              '  v_role varchar(20);',
              '  v_is_active boolean;',
              'BEGIN',
              '  IF NEW."assigned_trainer_id" IS NULL THEN',
              '    RETURN NEW;',
              '  END IF;',
              '',
              '  IF TG_OP = \'INSERT\' OR NEW."assigned_trainer_id" IS DISTINCT FROM OLD."assigned_trainer_id" THEN',
              '    -- FOR SHARE OF u, t prevents concurrent role/is_active changes or trainer deletion during assignment',
              '    SELECT u."role", u."is_active"',
              '      INTO v_role, v_is_active',
              '      FROM "public"."users" AS u',
              '      INNER JOIN "public"."trainers" AS t ON t."user_id" = u."id"',
              '     WHERE u."id" = NEW."assigned_trainer_id"',
              '       FOR SHARE OF u, t;',
              '',
              '    IF NOT FOUND OR v_role IS DISTINCT FROM \'TRAINER\' OR v_is_active IS NOT TRUE THEN',
              '      RAISE EXCEPTION \'Member assigned_trainer_id % must reference an active TRAINER user account\', NEW."assigned_trainer_id"',
              '        USING ERRCODE = \'check_violation\';',
              '    END IF;',
              '  END IF;',
              '',
              '  RETURN NEW;',
              'END;',
              '$$',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify function "enforce_member_assigned_trainer_active" exists',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
            params: ['public', 'enforce_member_assigned_trainer_active', 'f'],
            expectation: {
              expects: 'present',
              object: 'function "public"."enforce_member_assigned_trainer_active"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.trigger.members.trg_members_enforce_assigned_trainer_active',
        label: 'Create trigger "trg_members_enforce_assigned_trainer_active" on "members"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'trg_members_enforce_assigned_trainer_active',
            table: 'members',
          },
        },
        precheck: [
          {
            description: 'ensure trigger "trg_members_enforce_assigned_trainer_active" does not exist on "members"',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."members"', 'trg_members_enforce_assigned_trainer_active'],
            expectation: {
              expects: 'absent',
              object: 'trigger "trg_members_enforce_assigned_trainer_active" on "members"',
            },
          },
        ],
        execute: [
          {
            description: 'create trigger "trg_members_enforce_assigned_trainer_active" on "public"."members"',
            sql: [
              'CREATE TRIGGER "trg_members_enforce_assigned_trainer_active"',
              'BEFORE INSERT OR UPDATE OF "assigned_trainer_id" ON "public"."members"',
              'FOR EACH ROW',
              'EXECUTE FUNCTION "public"."enforce_member_assigned_trainer_active"()',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify trigger "trg_members_enforce_assigned_trainer_active" exists on "members"',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."members"', 'trg_members_enforce_assigned_trainer_active'],
            expectation: {
              expects: 'present',
              object: 'trigger "trg_members_enforce_assigned_trainer_active" on "members"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.function.prevent_member_consents_mutation',
        label: 'Create trigger function "prevent_member_consents_mutation" on "public"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'prevent_member_consents_mutation',
          },
        },
        precheck: [
          {
            description: 'ensure function "prevent_member_consents_mutation" does not exist',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
            params: ['public', 'prevent_member_consents_mutation', 'f'],
            expectation: {
              expects: 'absent',
              object: 'function "public"."prevent_member_consents_mutation"',
            },
          },
        ],
        execute: [
          {
            description: 'create function "public"."prevent_member_consents_mutation"()',
            sql: [
              'CREATE OR REPLACE FUNCTION "public"."prevent_member_consents_mutation"()',
              'RETURNS trigger',
              'LANGUAGE plpgsql',
              'SET search_path = pg_catalog, public',
              'AS $$',
              'BEGIN',
              '  IF TG_OP = \'UPDATE\' THEN',
              '    RAISE EXCEPTION \'member_consents is strictly append-only; UPDATE is prohibited\'',
              '      USING ERRCODE = \'insufficient_privilege\';',
              '  ELSIF TG_OP = \'DELETE\' THEN',
              '    RAISE EXCEPTION \'member_consents is strictly append-only; DELETE is prohibited\'',
              '      USING ERRCODE = \'insufficient_privilege\';',
              '  ELSIF TG_OP = \'TRUNCATE\' THEN',
              '    RAISE EXCEPTION \'member_consents is strictly append-only; TRUNCATE is prohibited\'',
              '      USING ERRCODE = \'insufficient_privilege\';',
              '  END IF;',
              '',
              '  RAISE EXCEPTION \'member_consents is strictly append-only; operation % is prohibited\', TG_OP',
              '    USING ERRCODE = \'insufficient_privilege\';',
              'END;',
              '$$',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify function "prevent_member_consents_mutation" exists',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
            params: ['public', 'prevent_member_consents_mutation', 'f'],
            expectation: {
              expects: 'present',
              object: 'function "public"."prevent_member_consents_mutation"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.trigger.member_consents.trg_member_consents_append_only',
        label: 'Create trigger "trg_member_consents_append_only" on "member_consents"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'trg_member_consents_append_only',
            table: 'member_consents',
          },
        },
        precheck: [
          {
            description: 'ensure trigger "trg_member_consents_append_only" does not exist on "member_consents"',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."member_consents"', 'trg_member_consents_append_only'],
            expectation: {
              expects: 'absent',
              object: 'trigger "trg_member_consents_append_only" on "member_consents"',
            },
          },
        ],
        execute: [
          {
            description: 'create trigger "trg_member_consents_append_only" on "public"."member_consents"',
            sql: [
              'CREATE TRIGGER "trg_member_consents_append_only"',
              'BEFORE UPDATE OR DELETE ON "public"."member_consents"',
              'FOR EACH ROW',
              'EXECUTE FUNCTION "public"."prevent_member_consents_mutation"()',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify trigger "trg_member_consents_append_only" exists on "member_consents"',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."member_consents"', 'trg_member_consents_append_only'],
            expectation: {
              expects: 'present',
              object: 'trigger "trg_member_consents_append_only" on "member_consents"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.trigger.member_consents.trg_member_consents_prevent_truncate',
        label: 'Create trigger "trg_member_consents_prevent_truncate" on "member_consents"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'dependency',
            name: 'trg_member_consents_prevent_truncate',
            table: 'member_consents',
          },
        },
        precheck: [
          {
            description: 'ensure trigger "trg_member_consents_prevent_truncate" does not exist on "member_consents"',
            sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."member_consents"', 'trg_member_consents_prevent_truncate'],
            expectation: {
              expects: 'absent',
              object: 'trigger "trg_member_consents_prevent_truncate" on "member_consents"',
            },
          },
        ],
        execute: [
          {
            description: 'create statement-level BEFORE TRUNCATE trigger "trg_member_consents_prevent_truncate" on "public"."member_consents"',
            sql: [
              'CREATE TRIGGER "trg_member_consents_prevent_truncate"',
              'BEFORE TRUNCATE ON "public"."member_consents"',
              'FOR EACH STATEMENT',
              'EXECUTE FUNCTION "public"."prevent_member_consents_mutation"()',
            ].join('\n'),
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify trigger "trg_member_consents_prevent_truncate" exists on "member_consents"',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
            params: ['"public"."member_consents"', 'trg_member_consents_prevent_truncate'],
            expectation: {
              expects: 'present',
              object: 'trigger "trg_member_consents_prevent_truncate" on "member_consents"',
            },
          },
        ],
      }),
      rawSql({
        id: 'rawSql.privileges.member_consents.revoke_public_mutations',
        label: 'Revoke PUBLIC UPDATE, DELETE, and TRUNCATE privileges on "member_consents"',
        operationClass: 'additive',
        target: {
          id: 'postgres',
          details: {
            schema: 'public',
            objectType: 'table',
            name: 'member_consents',
          },
        },
        precheck: [
          {
            description: 'ensure table "member_consents" exists before revoking PUBLIC mutation privileges',
            sql: 'SELECT EXISTS (SELECT 1 FROM "pg_class" AS c INNER JOIN "pg_namespace" AS n ON n."oid" = c."relnamespace" WHERE n."nspname" = $1 AND c."relname" = $2) AS "result"',
            params: ['public', 'member_consents'],
            expectation: {
              expects: 'present',
              object: 'table "member_consents"',
            },
          },
        ],
        execute: [
          {
            description: 'revoke UPDATE, DELETE, and TRUNCATE on "public"."member_consents" from PUBLIC',
            sql: 'REVOKE UPDATE, DELETE, TRUNCATE ON TABLE "public"."member_consents" FROM PUBLIC',
            params: [],
          },
        ],
        postcheck: [
          {
            description: 'verify PUBLIC has no UPDATE, DELETE, or TRUNCATE privilege on "member_consents"',
            sql: 'SELECT (NOT has_table_privilege(\'public\', $1, \'UPDATE\') AND NOT has_table_privilege(\'public\', $1, \'DELETE\') AND NOT has_table_privilege(\'public\', $1, \'TRUNCATE\')) AS "result"',
            params: ['"public"."member_consents"'],
            expectation: {
              expects: 'present',
              object: 'revoked PUBLIC UPDATE/DELETE/TRUNCATE on "member_consents"',
            },
          },
        ],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
