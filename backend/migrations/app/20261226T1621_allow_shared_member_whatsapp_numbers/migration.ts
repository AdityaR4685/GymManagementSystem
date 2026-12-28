#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/8ee9bc59b179ceb674593461a645ba689d4a66b20eb875cd2eacb4cab834406d/contract';
import startContract from '../../snapshots/8ee9bc59b179ceb674593461a645ba689d4a66b20eb875cd2eacb4cab834406d/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f225f81f728f3855fe6af79834e5076b25a4ae761211e851dcea8a3818c510e0/contract';
import endContract from '../../snapshots/f225f81f728f3855fe6af79834e5076b25a4ae761211e851dcea8a3818c510e0/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  rawSql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      rawSql({
  id: 'rawSql.function.enforce_member_whatsapp_number_policy',
  label: 'Create trigger function "enforce_member_whatsapp_number_policy" on "public"',
  operationClass: 'additive',
  target: {
    id: 'postgres',
    details: {
      schema: 'public',
      objectType: 'dependency',
      name: 'enforce_member_whatsapp_number_policy',
    },
  },
  precheck: [
    {
      description: 'ensure function "enforce_member_whatsapp_number_policy" does not exist',
      sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
      params: ['public', 'enforce_member_whatsapp_number_policy', 'f'],
      expectation: {
        expects: 'absent',
        object: 'function "public"."enforce_member_whatsapp_number_policy"',
      },
    },
  ],
  execute: [
    {
      description: 'create function "public"."enforce_member_whatsapp_number_policy"()',
      sql: [
        'CREATE OR REPLACE FUNCTION "public"."enforce_member_whatsapp_number_policy"()',
        'RETURNS trigger',
        'LANGUAGE plpgsql',
        'SET search_path = pg_catalog, public',
        'AS $$',
        'DECLARE',
        '  v_allow_shared boolean;',
        'BEGIN',
        '  PERFORM pg_catalog.pg_advisory_xact_lock(741852963::bigint);',
        '',
        '  SELECT gs."allow_shared_whatsapp_numbers"',
        '    INTO v_allow_shared',
        '    FROM "public"."gym_settings" AS gs',
        '   WHERE gs."singleton_key" = TRUE;',
        '',
        '  IF NOT FOUND THEN',
        '    RAISE EXCEPTION \'Gym settings singleton row is missing; cannot validate WhatsApp number policy\'',
        '      USING ERRCODE = \'check_violation\';',
        '  END IF;',
        '',
        '  IF v_allow_shared IS DISTINCT FROM TRUE THEN',
        '    IF EXISTS (',
        '      SELECT 1',
        '        FROM "public"."members" AS m',
        '       WHERE m."whatsapp_number_e164" = NEW."whatsapp_number_e164"',
        '         AND m."id" IS DISTINCT FROM NEW."id"',
        '    ) THEN',
        '      RAISE EXCEPTION \'WhatsApp number % is already assigned to another member while shared numbers are disabled\', NEW."whatsapp_number_e164"',
        '        USING ERRCODE = \'unique_violation\',',
        '              CONSTRAINT = \'members_whatsapp_number_e164_policy\';',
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
      description: 'verify function "enforce_member_whatsapp_number_policy" exists',
      sql: 'SELECT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
      params: ['public', 'enforce_member_whatsapp_number_policy', 'f'],
      expectation: {
        expects: 'present',
        object: 'function "public"."enforce_member_whatsapp_number_policy"',
      },
    },
  ],
}),
rawSql({
  id: 'rawSql.trigger.members.trg_members_enforce_whatsapp_number_policy',
  label: 'Create trigger "trg_members_enforce_whatsapp_number_policy" on "members"',
  operationClass: 'additive',
  target: {
    id: 'postgres',
    details: {
      schema: 'public',
      objectType: 'dependency',
      name: 'trg_members_enforce_whatsapp_number_policy',
      table: 'members',
    },
  },
  precheck: [
    {
      description: 'ensure WhatsApp policy trigger does not exist',
      sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
      params: ['"public"."members"', 'trg_members_enforce_whatsapp_number_policy'],
      expectation: {
        expects: 'absent',
        object: 'trigger "trg_members_enforce_whatsapp_number_policy" on "members"',
      },
    },
  ],
  execute: [
    {
      description: 'create WhatsApp policy trigger on members',
      sql: [
        'CREATE TRIGGER "trg_members_enforce_whatsapp_number_policy"',
        'BEFORE INSERT OR UPDATE OF "whatsapp_number_e164" ON "public"."members"',
        'FOR EACH ROW',
        'EXECUTE FUNCTION "public"."enforce_member_whatsapp_number_policy"()',
      ].join('\n'),
      params: [],
    },
  ],
  postcheck: [
    {
      description: 'verify WhatsApp policy trigger exists',
      sql: 'SELECT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
      params: ['"public"."members"', 'trg_members_enforce_whatsapp_number_policy'],
      expectation: {
        expects: 'present',
        object: 'trigger "trg_members_enforce_whatsapp_number_policy" on "members"',
      },
    },
  ],
}),
rawSql({
  id: 'rawSql.function.prevent_disabling_shared_member_whatsapp_numbers',
  label: 'Create trigger function "prevent_disabling_shared_member_whatsapp_numbers" on "public"',
  operationClass: 'additive',
  target: {
    id: 'postgres',
    details: {
      schema: 'public',
      objectType: 'dependency',
      name: 'prevent_disabling_shared_member_whatsapp_numbers',
    },
  },
  precheck: [
    {
      description: 'ensure function does not exist',
      sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
      params: ['public', 'prevent_disabling_shared_member_whatsapp_numbers', 'f'],
      expectation: {
        expects: 'absent',
        object: 'function "public"."prevent_disabling_shared_member_whatsapp_numbers"',
      },
    },
  ],
  execute: [
    {
      description: 'create shared WhatsApp disable protection function',
      sql: [
        'CREATE OR REPLACE FUNCTION "public"."prevent_disabling_shared_member_whatsapp_numbers"()',
        'RETURNS trigger',
        'LANGUAGE plpgsql',
        'SET search_path = pg_catalog, public',
        'AS $$',
        'DECLARE',
        '  v_duplicate_number varchar(20);',
        'BEGIN',
        '  PERFORM pg_catalog.pg_advisory_xact_lock(741852963::bigint);',
        '',
        '  IF NEW."allow_shared_whatsapp_numbers" IS DISTINCT FROM TRUE THEN',
        '    SELECT m."whatsapp_number_e164"',
        '      INTO v_duplicate_number',
        '      FROM "public"."members" AS m',
        '     GROUP BY m."whatsapp_number_e164"',
        '    HAVING COUNT(*) > 1',
        '     LIMIT 1;',
        '',
        '    IF FOUND THEN',
        '      RAISE EXCEPTION \'Cannot disable shared WhatsApp numbers while duplicate member numbers exist: %\', v_duplicate_number',
        '        USING ERRCODE = \'check_violation\',',
        '              CONSTRAINT = \'members_whatsapp_number_e164_policy\';',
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
      description: 'verify shared WhatsApp disable protection function exists',
      sql: 'SELECT EXISTS (SELECT 1 FROM "pg_proc" AS p INNER JOIN "pg_namespace" AS n ON n."oid" = p."pronamespace" WHERE n."nspname" = $1 AND p."proname" = $2 AND p."prokind" = $3) AS "result"',
      params: ['public', 'prevent_disabling_shared_member_whatsapp_numbers', 'f'],
      expectation: {
        expects: 'present',
        object: 'function "public"."prevent_disabling_shared_member_whatsapp_numbers"',
      },
    },
  ],
}),
rawSql({
  id: 'rawSql.trigger.gym_settings.trg_gym_settings_prevent_shared_whatsapp_disable',
  label: 'Create trigger "trg_gym_settings_prevent_shared_whatsapp_disable" on "gym_settings"',
  operationClass: 'additive',
  target: {
    id: 'postgres',
    details: {
      schema: 'public',
      objectType: 'dependency',
      name: 'trg_gym_settings_prevent_shared_whatsapp_disable',
      table: 'gym_settings',
    },
  },
  precheck: [
    {
      description: 'ensure shared WhatsApp settings trigger does not exist',
      sql: 'SELECT NOT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
      params: ['"public"."gym_settings"', 'trg_gym_settings_prevent_shared_whatsapp_disable'],
      expectation: {
        expects: 'absent',
        object: 'trigger "trg_gym_settings_prevent_shared_whatsapp_disable" on "gym_settings"',
      },
    },
  ],
  execute: [
    {
      description: 'create shared WhatsApp settings protection trigger',
      sql: [
        'CREATE TRIGGER "trg_gym_settings_prevent_shared_whatsapp_disable"',
        'BEFORE UPDATE OF "allow_shared_whatsapp_numbers" ON "public"."gym_settings"',
        'FOR EACH ROW',
        'EXECUTE FUNCTION "public"."prevent_disabling_shared_member_whatsapp_numbers"()',
      ].join('\n'),
      params: [],
    },
  ],
  postcheck: [
    {
      description: 'verify shared WhatsApp settings trigger exists',
      sql: 'SELECT EXISTS (SELECT 1 FROM "pg_trigger" AS t WHERE t."tgrelid" = to_regclass($1) AND t."tgname" = $2 AND NOT t."tgisinternal") AS "result"',
      params: ['"public"."gym_settings"', 'trg_gym_settings_prevent_shared_whatsapp_disable'],
      expectation: {
        expects: 'present',
        object: 'trigger "trg_gym_settings_prevent_shared_whatsapp_disable" on "gym_settings"',
      },
    },
  ],
}),
      this.dropConstraint({
        schema: 'public',
        table: 'members',
        constraint: 'members_whatsapp_number_e164_key',
      }),
      this.createIndex({
        schema: 'public',
        table: 'members',
        index: 'members_whatsapp_number_e164_idx',
        columns: ['whatsapp_number_e164'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
