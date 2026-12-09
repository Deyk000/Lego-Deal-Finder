export const migrations = [
  `CREATE TABLE catalogue(
    set_number TEXT NOT NULL, variant TEXT NOT NULL, name TEXT NOT NULL, theme TEXT,
    gtin TEXT, upc TEXT, payload TEXT NOT NULL, PRIMARY KEY(set_number,variant)
  );
  CREATE INDEX catalogue_gtin ON catalogue(gtin);
  CREATE INDEX catalogue_upc ON catalogue(upc);
  CREATE INDEX catalogue_theme_name ON catalogue(theme,name);
  CREATE TABLE price_day(
    set_number TEXT NOT NULL, variant TEXT NOT NULL, day TEXT NOT NULL,
    price_eur_cents INTEGER NOT NULL CHECK(price_eur_cents>0),
    PRIMARY KEY(set_number,variant,day),
    FOREIGN KEY(set_number,variant) REFERENCES catalogue(set_number,variant)
  );
  CREATE TABLE archive(
    kind TEXT NOT NULL, key TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(kind,key)
  );
  CREATE TABLE preference(key TEXT PRIMARY KEY,payload TEXT NOT NULL);`,
  `CREATE TABLE refresh_job(
    source TEXT NOT NULL, job_key TEXT NOT NULL, due INTEGER, last_success INTEGER,
    failures INTEGER NOT NULL DEFAULT 0, cursor TEXT, detail TEXT, PRIMARY KEY(source,job_key)
  );
  CREATE INDEX refresh_due ON refresh_job(due);
  CREATE TABLE local_notification(
    event_key TEXT PRIMARY KEY, set_number TEXT NOT NULL, created INTEGER NOT NULL,
    kind TEXT NOT NULL, payload TEXT NOT NULL, delivered INTEGER
  );`,
  `CREATE TABLE direct_listing(
    url TEXT PRIMARY KEY, source TEXT NOT NULL, set_number TEXT NOT NULL, checked INTEGER NOT NULL,
    sellable INTEGER NOT NULL, payload TEXT NOT NULL
  );
  CREATE INDEX direct_set ON direct_listing(set_number);`,
];

export async function migrate(db) {
  await db.execAsync('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
  await db.withExclusiveTransactionAsync(async tx=>{
    const {user_version:version}=await tx.getFirstAsync('PRAGMA user_version');
    if(version>migrations.length)throw Error('Local database requires a newer Brickwatch version');
    for(let i=version;i<migrations.length;i++){
      await tx.execAsync(migrations[i]);
      await tx.execAsync('PRAGMA user_version='+ (i+1));
    }
  });
}
