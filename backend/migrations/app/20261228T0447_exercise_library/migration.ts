#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0d7c274d013e85b8dc7b8a696556ca86332bfefcdef245a50236800aa7cb533b/contract';
import endContract from '../../snapshots/0d7c274d013e85b8dc7b8a696556ca86332bfefcdef245a50236800aa7cb533b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/f225f81f728f3855fe6af79834e5076b25a4ae761211e851dcea8a3818c510e0/contract';
import startContract from '../../snapshots/f225f81f728f3855fe6af79834e5076b25a4ae761211e851dcea8a3818c510e0/contract.json' with { type: 'json' };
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
        table: 'exercise_categories',
        columns: [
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
          col('is_active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('slug', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('sort_order', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'exercises',
        columns: [
          col('category_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1' },
          }),
          col('created_by_user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('default_met_value', 'numeric(4,2)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 4, scale: 2 } },
          }),
          col('difficulty_level', 'character varying(20)', {
            notNull: true,
            default: lit('BEGINNER'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('instructions', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('is_active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('safety_guidance', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('target_muscle', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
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
            'chk_exercises_difficulty_level_7ab7a181',
            sql`difficulty_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'exercise_categories',
        constraint: 'exercise_categories_name_key',
        columns: ['name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'exercise_categories',
        constraint: 'exercise_categories_slug_key',
        columns: ['slug'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'exercises',
        constraint: 'exercises_name_key',
        columns: ['name'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'exercises',
        index: 'exercises_category_id_idx_da7213d4',
        columns: ['category_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'exercises',
        index: 'exercises_created_by_user_id_idx_764eade2',
        columns: ['created_by_user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'exercises',
        foreignKey: {
          name: 'exercises_category_id_fkey',
          columns: ['category_id'],
          references: { schema: 'public', table: 'exercise_categories', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'exercises',
        foreignKey: {
          name: 'exercises_created_by_user_id_fkey',
          columns: ['created_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
