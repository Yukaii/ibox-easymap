import { buildTables, type PostTables } from './translateLocation';

/** The Chunghwa Post road and district tables (scripts/i18n/post-tables.json, open data), indexed. */
export async function loadPostTables(): Promise<PostTables> {
  const post = (await Bun.file(new URL('./post-tables.json', import.meta.url)).json()) as {
    roads: [string, string][];
    districts: [string, string][];
  };
  return buildTables(
    post.roads,
    post.districts.map(([zh, en]) => ({ zh, en })),
  );
}
