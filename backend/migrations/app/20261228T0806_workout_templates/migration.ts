#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0d7c274d013e85b8dc7b8a696556ca86332bfefcdef245a50236800aa7cb533b/contract';
import startContract from '../../snapshots/0d7c274d013e85b8dc7b8a696556ca86332bfefcdef245a50236800aa7cb533b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f233554858ab3097ac58c27f9537b96dba58d7fa4e28ccc60863785c8843c01f/contract';
import endContract from '../../snapshots/f233554858ab3097ac58c27f9537b96dba58d7fa4e28ccc60863785c8843c01f/contract.json' with { type: 'json' };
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
        table: 'workout_template_days',
        columns: [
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
          col('workout_template_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('chk_workout_template_days_number_a83b5e4c', sql`day_number > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'workout_template_exercises',
        columns: [
          col('custom_notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('duration_seconds', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('exercise_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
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
          col('workout_template_day_id', 'uuid', {
            notNull: true,
            codecRef: { codecId: 'pg/uuid@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_workout_template_exercises_duration_e3f8f01a',
            sql`duration_seconds IS NULL OR duration_seconds > 0`,
          ),
          checkExpression(
            'chk_workout_template_exercises_values_858b05e7',
            sql`sort_order > 0 AND sets > 0 AND rest_seconds >= 0`,
          ),
          checkExpression(
            'chk_workout_template_exercises_weight_38951f69',
            sql`recommended_weight_kg IS NULL OR recommended_weight_kg > 0`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'workout_templates',
        columns: [
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('created_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fitness_goal', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('fitness_level', 'character varying(20)', {
            notNull: true,
            default: lit('BEGINNER'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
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
          col('name', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('template_type', 'character varying(25)', {
            notNull: true,
            default: lit('REGULAR_GOAL'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 25 } },
          }),
          col('total_days', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
          col('updated_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_workout_templates_beginner_15_day_096a4de1',
            sql`template_type <> 'BEGINNER_15_DAY' OR (total_days = 15 AND fitness_level = 'BEGINNER')`,
          ),
          checkExpression(
            'chk_workout_templates_goal_48343774',
            sql`(template_type = 'REGULAR_GOAL' AND fitness_goal IS NOT NULL AND fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN')) OR (template_type = 'BEGINNER_15_DAY' AND (fitness_goal IS NULL OR fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN')))`,
          ),
          checkExpression(
            'chk_workout_templates_level_ea2b848c',
            sql`fitness_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')`,
          ),
          checkExpression('chk_workout_templates_total_days_93863096', sql`total_days > 0`),
          checkExpression(
            'chk_workout_templates_type_270f98b6',
            sql`template_type IN ('REGULAR_GOAL', 'BEGINNER_15_DAY')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'workout_template_days',
        constraint: 'workout_template_days_template_day_key',
        columns: ['workout_template_id', 'day_number'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'workout_template_days',
        index: 'workout_template_days_workout_template_id_idx_df55621a',
        columns: ['workout_template_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'workout_template_exercises',
        index: 'workout_template_exercises_exercise_id_idx_b01d81a7',
        columns: ['exercise_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'workout_template_exercises',
        index: 'workout_template_exercises_workout_template_day_id_idx_55d7b995',
        columns: ['workout_template_day_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'workout_templates',
        index: 'workout_templates_created_by_user_id_idx_764eade2',
        columns: ['created_by_user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'workout_template_days',
        foreignKey: {
          name: 'workout_template_days_workout_template_id_fkey',
          columns: ['workout_template_id'],
          references: { schema: 'public', table: 'workout_templates', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'workout_template_exercises',
        foreignKey: {
          name: 'workout_template_exercises_exercise_id_fkey',
          columns: ['exercise_id'],
          references: { schema: 'public', table: 'exercises', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'workout_template_exercises',
        foreignKey: {
          name: 'workout_template_exercises_workout_template_day_id_fkey',
          columns: ['workout_template_day_id'],
          references: { schema: 'public', table: 'workout_template_days', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'workout_templates',
        foreignKey: {
          name: 'workout_templates_created_by_user_id_fkey',
          columns: ['created_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
