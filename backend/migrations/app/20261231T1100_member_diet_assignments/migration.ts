#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3cedc420375355ea7f231a0554309aea778df14513e473ea2624557a2fa9d483/contract';
import endContract from '../../snapshots/3cedc420375355ea7f231a0554309aea778df14513e473ea2624557a2fa9d483/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b63818a5ab3f2ed553ad9737b224541217d88bf4cd83de1b0f8c142e23f57ca8/contract';
import startContract from '../../snapshots/b63818a5ab3f2ed553ad9737b224541217d88bf4cd83de1b0f8c142e23f57ca8/contract.json' with { type: 'json' };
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
        table: 'member_diet_assignments',
        columns: [
          col('allergy_override_note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('assigned_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('food_preference', 'character varying(20)', {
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
            'chk_member_diet_assignments_dates_270a2bf2',
            sql`ended_at IS NULL OR ended_at >= started_at`,
          ),
          checkExpression(
            'chk_member_diet_assignments_fitness_goal_116a0db1',
            sql`fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN')`,
          ),
          checkExpression(
            'chk_member_diet_assignments_food_preference_b338c7db',
            sql`food_preference IN ('VEG', 'NON_VEG')`,
          ),
          checkExpression(
            'chk_member_diet_assignments_status_47ee3ba7',
            sql`status IN ('ACTIVE', 'COMPLETED', 'SUPERSEDED', 'ARCHIVED')`,
          ),
          checkExpression('chk_member_diet_assignments_version_4294eda8', sql`version_number > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'member_diet_meals',
        columns: [
          col('food_items', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_optional', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('meal_slot', 'character varying(25)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 25 } },
          }),
          col('member_diet_assignment_id', 'uuid', {
            notNull: true,
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('nutrition_info', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('sort_order', 'int2', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int2@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_member_diet_meals_meal_slot_bb36a909',
            sql`meal_slot IN ('BREAKFAST', 'LUNCH', 'EVENING_SNACKS', 'DINNER', 'PRE_WORKOUT', 'POST_WORKOUT')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'member_diet_assignments',
        constraint: 'member_diet_assignments_member_version_key',
        columns: ['member_id', 'version_number'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_diet_assignments',
        index: 'member_diet_assignments_assigned_by_user_id_idx_d0f852df',
        columns: ['assigned_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_diet_assignments',
        index: 'member_diet_assignments_member_id_idx_10d5a0e2',
        columns: ['member_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_diet_assignments',
        index: 'member_diet_assignments_member_status_idx',
        columns: ['member_id', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_diet_assignments',
        index: 'member_diet_assignments_one_active_per_member_idx_88a895d0',
        columns: ['member_id'],
        extras: { where: sql`status = 'ACTIVE'`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_diet_assignments',
        index: 'member_diet_assignments_source_template_idx',
        columns: ['source_template_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'member_diet_meals',
        index: 'member_diet_meals_assignment_id_idx',
        columns: ['member_diet_assignment_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_diet_assignments',
        foreignKey: {
          name: 'member_diet_assignments_assigned_by_user_id_fkey',
          columns: ['assigned_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_diet_assignments',
        foreignKey: {
          name: 'member_diet_assignments_member_id_fkey',
          columns: ['member_id'],
          references: { schema: 'public', table: 'members', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_diet_assignments',
        foreignKey: {
          name: 'member_diet_assignments_source_template_id_fkey',
          columns: ['source_template_id'],
          references: { schema: 'public', table: 'diet_templates', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'member_diet_meals',
        foreignKey: {
          name: 'member_diet_meals_member_diet_assignment_id_fkey',
          columns: ['member_diet_assignment_id'],
          references: { schema: 'public', table: 'member_diet_assignments', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
