#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/d65a07cf645a75e505827aa4c760eeed4f0ed89ee2cfb8442d7c03da01c752f8/contract';
import endContract from '../../snapshots/d65a07cf645a75e505827aa4c760eeed4f0ed89ee2cfb8442d7c03da01c752f8/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/f233554858ab3097ac58c27f9537b96dba58d7fa4e28ccc60863785c8843c01f/contract';
import startContract from '../../snapshots/f233554858ab3097ac58c27f9537b96dba58d7fa4e28ccc60863785c8843c01f/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'member_workout_assignments',
        columns: [
          col('assigned_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('assignment_type', 'character varying(25)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 25 } },
          }),
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('ended_at', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('fitness_goal', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('member_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('plan_name', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('source_template_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('started_at', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('status', 'character varying(20)', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('version_number', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_member_workout_assignments_dates_270a2bf2',
            sql`ended_at IS NULL OR ended_at >= started_at`,
          ),
          checkExpression(
            'chk_member_workout_assignments_goal_116a0db1',
            sql`fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN')`,
          ),
          checkExpression(
            'chk_member_workout_assignments_status_47ee3ba7',
            sql`status IN ('ACTIVE', 'COMPLETED', 'SUPERSEDED', 'ARCHIVED')`,
          ),
          checkExpression(
            'chk_member_workout_assignments_type_359eaed4',
            sql`assignment_type IN ('REGULAR_GOAL', 'BEGINNER_15_DAY', 'CUSTOM')`,
          ),
          checkExpression(
            'chk_member_workout_assignments_version_4294eda8',
            sql`version_number > 0`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'member_workout_days',
        columns: [
          col('assignment_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('day_number', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
          col('day_title', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_rest_day', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('scheduled_date', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('chk_member_workout_days_number_a83b5e4c', sql`day_number > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'member_workout_exercises',
        columns: [
          col('custom_instructions', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('duration_seconds', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('exercise_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('member_workout_day_id', 'uuid', {
            notNull: true,
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('recommended_weight_kg', 'numeric(6,2)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 6, scale: 2 } },
          }),
          col('rest_seconds', 'int4', {
            notNull: true,
            default: lit(60),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('sets', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
          col('sort_order', 'int2', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int2@1' },
          }),
          col('target_reps', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_member_workout_exercises_duration_e3f8f01a',
            sql`duration_seconds IS NULL OR duration_seconds > 0`,
          ),
          checkExpression(
            'chk_member_workout_exercises_values_858b05e7',
            sql`sort_order > 0 AND sets > 0 AND rest_seconds >= 0`,
          ),
          checkExpression(
            'chk_member_workout_exercises_weight_38951f69',
            sql`recommended_weight_kg IS NULL OR recommended_weight_kg > 0`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'member_workout_assignments',
        constraint: 'member_workout_assignments_member_version_key',
        columns: ['member_id', 'version_number'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'member_workout_days',
        constraint: 'member_workout_days_assignment_day_key',
        columns: ['assignment_id', 'day_number'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_workout_assignments',
        index: 'member_workout_assignments_assigned_by_user_id_idx_d0f852df',
        columns: ['assigned_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_workout_assignments',
        index: 'member_workout_assignments_member_id_idx_10d5a0e2',
        columns: ['member_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_workout_assignments',
        index: 'member_workout_assignments_member_status_idx',
        columns: ['member_id', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_workout_assignments',
        index: 'member_workout_assignments_one_active_per_member_idx_88a895d0',
        columns: ['member_id'],
        extras: { where: sql`status = 'ACTIVE'`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_workout_assignments',
        index: 'member_workout_assignments_source_template_idx',
        columns: ['source_template_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_workout_days',
        index: 'member_workout_days_assignment_id_idx',
        columns: ['assignment_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_workout_exercises',
        index: 'member_workout_exercises_day_id_idx',
        columns: ['member_workout_day_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_workout_exercises',
        index: 'member_workout_exercises_exercise_id_idx',
        columns: ['exercise_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_workout_assignments',
        foreignKey: {
          name: 'member_workout_assignments_assigned_by_user_id_fkey',
          columns: ['assigned_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_workout_assignments',
        foreignKey: {
          name: 'member_workout_assignments_member_id_fkey',
          columns: ['member_id'],
          references: { schema: 'public', table: 'members', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_workout_assignments',
        foreignKey: {
          name: 'member_workout_assignments_source_template_id_fkey',
          columns: ['source_template_id'],
          references: { schema: 'public', table: 'workout_templates', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_workout_days',
        foreignKey: {
          name: 'member_workout_days_assignment_id_fkey',
          columns: ['assignment_id'],
          references: { schema: 'public', table: 'member_workout_assignments', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_workout_exercises',
        foreignKey: {
          name: 'member_workout_exercises_member_workout_day_id_fkey',
          columns: ['member_workout_day_id'],
          references: { schema: 'public', table: 'member_workout_days', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_workout_exercises',
        foreignKey: {
          name: 'member_workout_exercises_exercise_id_fkey',
          columns: ['exercise_id'],
          references: { schema: 'public', table: 'exercises', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
