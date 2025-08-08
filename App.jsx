import React, { useEffect, useState } from 'react';

const API = (path) => 'http://localhost:4000' + path;

export default function App(){
  const [view, setView] = useState('dashboard');
  const [trucks, setTrucks] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loads, setLoads] = useState([]);

  useEffect(()=>{ fetchAll(); }, []);

  async function fetchAll(){
    const [t,d,l] = await Promise.all([
      fetch(API('/trucks')).then(r=>r.json()).catch(()=>[]),
      fetch(API('/drivers')).then(r=>r.json()).catch(()=>[]),
      fetch(API('/loads')).then(r=>r.json()).catch(()=>[])
    ]);
    setTrucks(t); setDrivers(d); setLoads(l);
  }

  async function add(entity, obj){
    await fetch(API('/'+entity), {
      method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(obj)
    });
    fetchAll();
  }
  async function remove(entity, id){
    await fetch(API('/'+entity+'/'+id), { method:'DELETE' });
    fetchAll();
  }
  async function update(entity, id, patch){
    await fetch(API('/'+entity+'/'+id), { method:'PUT', headers:{'content-type':'application/json'}, body: JSON.stringify(patch) });
    fetchAll();
  }

  const totalRevenue = loads.reduce((s,l)=>s + (Number(l.rate)||0), 0);
  const trucksAvailable = trucks.filter(t=>t.status==='Available').length;

  return (
    <div style={{fontFamily:'Inter, Arial', padding:20}}>
      <header style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <h1>Trucking Manager</h1>
        <nav>
          <button onClick={()=>setView('dashboard')}>Dashboard</button>{' '}
          <button onClick={()=>setView('trucks')}>Trucks</button>{' '}
          <button onClick={()=>setView('drivers')}>Drivers</button>{' '}
          <button onClick={()=>setView('loads')}>Loads</button>
        </nav>
      </header>
      <main style={{display:'flex', gap:20, marginTop:20}}>
        <section style={{flex:2, background:'#fff', padding:16, borderRadius:8}}>
          {view==='dashboard' && (
            <>
              <h2>Dashboard</h2>
              <div style={{display:'flex', gap:12}}>
                <Card label='Trucks' value={trucks.length} />
                <Card label='Drivers' value={drivers.length} />
                <Card label='Active Loads' value={loads.length} />
                <Card label='Available' value={trucksAvailable} />
              </div>
              <div style={{marginTop:12}}>Monthly revenue (sample): ${totalRevenue}</div>
            </>
          )}

          {view==='trucks' && <Trucks trucks={trucks} add={t=>add('trucks', t)} update={update} remove={remove} />}
          {view==='drivers' && <Drivers drivers={drivers} trucks={trucks} add={d=>add('drivers', d)} remove={remove} />}
          {view==='loads' && <Loads loads={loads} drivers={drivers} trucks={trucks} add={l=>add('loads', l)} remove={remove} update={update} />}
        </section>

        <aside style={{width:320, background:'#fff', padding:16, borderRadius:8}}>
          <h3>Quick Actions</h3>
          <button onClick={()=>alert('Export coming soon')}>Export CSVs</button>
          <div style={{marginTop:12, color:'#666'}}>This demo uses a local backend (SQLite). For production, swap to Postgres and add authentication.</div>
        </aside>
      </main>
    </div>
  )
}

function Card({label,value}){
  return <div style={{padding:12, border:'1px solid #eee', borderRadius:6, minWidth:90, textAlign:'center'}}><div style={{fontWeight:700}}>{value}</div><div style={{color:'#666'}}>{label}</div></div>
}

function Trucks({trucks, add, update, remove}){
  const [f,setF] = useState({id:'', plate:'', model:'', status:'Available', lastService:''});
  function submit(e){ e.preventDefault(); if(!f.id) f.id = 'T-'+Math.floor(1000+Math.random()*9000); add(f); setF({id:'', plate:'', model:'', status:'Available', lastService:''}) }
  return (
    <div>
      <h2>Trucks</h2>
      <form onSubmit={submit} style={{display:'flex', gap:8, marginBottom:12}}>
        <input placeholder='Plate' value={f.plate} onChange={e=>setF({...f,plate:e.target.value})} />
        <input placeholder='Model' value={f.model} onChange={e=>setF({...f,model:e.target.value})} />
        <input placeholder='Last service' value={f.lastService} onChange={e=>setF({...f,lastService:e.target.value})} />
        <button>Add</button>
      </form>

      <div>
        {trucks.map(t=>(
          <div key={t.id} style={{padding:8, borderBottom:'1px solid #f0f0f0', display:'flex', justifyContent:'space-between'}}>
            <div>
              <div style={{fontWeight:600}}>{t.model} <small style={{color:'#999'}}>{t.plate}</small></div>
              <div style={{color:'#888', fontSize:13}}>Status: {t.status} • Last: {t.lastService||'—'}</div>
            </div>
            <div>
              <button onClick={()=>update('trucks', t.id, {status: t.status==='Available'?'On Load':'Available'})}>Toggle</button>{' '}
              <button onClick={()=>remove('trucks', t.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Drivers({drivers, trucks, add, remove}){
  const [f,setF] = useState({id:'', name:'', phone:'', truckId:''});
  function submit(e){ e.preventDefault(); if(!f.id) f.id = 'D-'+Math.floor(1000+Math.random()*9000); add(f); setF({id:'', name:'', phone:'', truckId:''}) }
  return (
    <div>
      <h2>Drivers</h2>
      <form onSubmit={submit} style={{display:'flex', gap:8, marginBottom:12}}>
        <input placeholder='Full name' value={f.name} onChange={e=>setF({...f,name:e.target.value})} />
        <input placeholder='Phone' value={f.phone} onChange={e=>setF({...f,phone:e.target.value})} />
        <select value={f.truckId} onChange={e=>setF({...f,truckId:e.target.value})}>
          <option value=''>Unassigned</option>
          {trucks.map(t=> <option key={t.id} value={t.id}>{t.id} — {t.plate}</option>)}
        </select>
        <button>Add</button>
      </form>

      <div>
        {drivers.map(d=>(
          <div key={d.id} style={{padding:8, borderBottom:'1px solid #f0f0f0', display:'flex', justifyContent:'space-between'}}>
            <div>
              <div style={{fontWeight:600}}>{d.name}</div>
              <div style={{color:'#888', fontSize:13}}>{d.phone} • Truck: {d.truckId || '—'}</div>
            </div>
            <div>
              <button onClick={()=>remove('drivers', d.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Loads({loads, drivers, trucks, add, remove, update}){
  const [f,setF] = useState({id:'', origin:'', dest:'', truckId:'', driverId:'', status:'Planned', rate:''});
  function submit(e){ e.preventDefault(); if(!f.id) f.id = 'L-'+Math.floor(1000+Math.random()*9000); add(f); setF({id:'', origin:'', dest:'', truckId:'', driverId:'', status:'Planned', rate:''}) }
  return (
    <div>
      <h2>Loads</h2>
      <form onSubmit={submit} style={{display:'flex', gap:8, marginBottom:12, flexWrap:'wrap'}}>
        <input placeholder='Origin' value={f.origin} onChange={e=>setF({...f,origin:e.target.value})} />
        <input placeholder='Destination' value={f.dest} onChange={e=>setF({...f,dest:e.target.value})} />
        <select value={f.truckId} onChange={e=>setF({...f,truckId:e.target.value})}><option value=''>No truck</option>{trucks.map(t=> <option key={t.id} value={t.id}>{t.id}</option>)}</select>
        <select value={f.driverId} onChange={e=>setF({...f,driverId:e.target.value})}><option value=''>No driver</option>{drivers.map(d=> <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <input placeholder='Rate' value={f.rate} onChange={e=>setF({...f,rate:e.target.value})} />
        <button>Add</button>
      </form>

      <div>
        {loads.map(l=>(
          <div key={l.id} style={{padding:8, borderBottom:'1px solid #f0f0f0', display:'flex', justifyContent:'space-between'}}>
            <div>
              <div style={{fontWeight:600}}>{l.origin} → {l.dest} <small style={{color:'#999'}}>${l.rate}</small></div>
              <div style={{color:'#888', fontSize:13}}>Truck: {l.truckId||'—'} • Status: {l.status}</div>
            </div>
            <div>
              <button onClick={()=>update('loads', l.id, {status: l.status==='Completed' ? 'Invoiced' : 'In Transit'})}>Advance</button>{' '}
              <button onClick={()=>remove('loads', l.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
