const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');
const dbFile = path.join(__dirname, 'data.db');
const db = new Database(dbFile);

// Initialize tables
db.prepare(`CREATE TABLE IF NOT EXISTS trucks (
  id TEXT PRIMARY KEY,
  plate TEXT,
  model TEXT,
  status TEXT,
  lastService TEXT
)`).run();

db.prepare(`CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY,
  name TEXT,
  phone TEXT,
  truckId TEXT
)`).run();

db.prepare(`CREATE TABLE IF NOT EXISTS loads (
  id TEXT PRIMARY KEY,
  origin TEXT,
  dest TEXT,
  truckId TEXT,
  driverId TEXT,
  status TEXT,
  rate REAL
)`).run();

const app = express();
app.use(cors());
app.use(express.json());

// Helper: CRUD for a table
function getAll(table){
  return app.get(`/${table}`, (req, res) => {
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    res.json(rows);
  });
}
function create(table, fields){
  return app.post(`/${table}`, (req, res) => {
    const obj = req.body;
    const cols = fields.join(', ');
    const placeholders = fields.map(f=>'@'+f).join(', ');
    const stmt = db.prepare(`INSERT INTO ${table}(${cols}) VALUES(${placeholders})`);
    try {
      stmt.run(obj);
      res.json({ok:true});
    } catch(e){
      res.status(400).json({ok:false, error:e.message});
    }
  });
}
function update(table, key='id'){
  return app.put(`/${table}/:${key}`, (req, res) => {
    const id = req.params[key];
    const obj = req.body;
    const sets = Object.keys(obj).map(k=>k+'=@'+k).join(', ');
    const stmt = db.prepare(`UPDATE ${table} SET ${sets} WHERE ${key}=@id`);
    try {
      stmt.run({...obj, id});
      res.json({ok:true});
    } catch(e){
      res.status(400).json({ok:false, error:e.message});
    }
  });
}
function remove(table, key='id'){
  return app.delete(`/${table}/:${key}`, (req, res) => {
    const id = req.params[key];
    const stmt = db.prepare(`DELETE FROM ${table} WHERE ${key}=@id`);
    stmt.run({id});
    res.json({ok:true});
  });
}

// Trucks
getAll('trucks');
create('trucks', ['id','plate','model','status','lastService']);
update('trucks');
remove('trucks');

// Drivers
getAll('drivers');
create('drivers', ['id','name','phone','truckId']);
update('drivers');
remove('drivers');

// Loads
getAll('loads');
create('loads', ['id','origin','dest','truckId','driverId','status','rate']);
update('loads');
remove('loads');

// Simple health
app.get('/health', (req,res)=>res.json({ok:true}));

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log('Server listening on', PORT));
