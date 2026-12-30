#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b63818a5ab3f2ed553ad9737b224541217d88bf4cd83de1b0f8c142e23f57ca8/contract';
import endContract from '../../snapshots/b63818a5ab3f2ed553ad9737b224541217d88bf4cd83de1b0f8c142e23f57ca8/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d65a07cf645a75e505827aa4c760eeed4f0ed89ee2cfb8442d7c03da01c752f8/contract';
import startContract from '../../snapshots/d65a07cf645a75e505827aa4c760eeed4f0ed89ee2cfb8442d7c03da01c752f8/contract.json' with { type: 'json' };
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
        table: 'diet_template_meals',
        columns: [
          col('diet_template_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
            'chk_diet_template_meals_meal_slot_bb36a909',
            sql`meal_slot IN ('BREAKFAST', 'LUNCH', 'EVENING_SNACKS', 'DINNER', 'PRE_WORKOUT', 'POST_WORKOUT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'diet_templates',
        columns: [
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('created_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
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
          col('is_active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('updated_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_diet_templates_fitness_goal_116a0db1',
            sql`fitness_goal IN ('MUSCLE_GAIN', 'FAT_LOSS', 'WEIGHT_GAIN')`,
          ),
          checkExpression(
            'chk_diet_templates_food_preference_b338c7db',
            sql`food_preference IN ('VEG', 'NON_VEG')`,
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'diet_template_meals',
        index: 'diet_template_meals_diet_template_id_idx_36a537d7',
        columns: ['diet_template_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'diet_templates',
        index: 'diet_templates_created_by_user_id_idx_764eade2',
        columns: ['created_by_user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'diet_template_meals',
        foreignKey: {
          name: 'diet_template_meals_diet_template_id_fkey',
          columns: ['diet_template_id'],
          references: { schema: 'public', table: 'diet_templates', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'diet_templates',
        foreignKey: {
          name: 'diet_templates_created_by_user_id_fkey',
          columns: ['created_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
