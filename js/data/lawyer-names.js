// Synthetic combinations only. No sign-in, profile or registry data.
const given = ['Ari','Imani','Jules','Bea','Cameron','Gita','Ellis','Hana','Kei','Jo','Leila','Lin','Malik','Milo','Nia','Noor','Nico','Priya','Rae','Remy','Sofia','Tariq','Theo','Wren','Zuri'];
const family = ['Archer','Bello','Brooks','Calder','Chen','Costa','Delgado','Farah','Grant','Iyer','Kim','Larsen','Lin','March','Mensah','Moreno','Okafor','Park','Patel','Reed','Rivera','Singh','Stone','Tran','Vega','West'];
export function nameOptions(count=6,rng=Math.random){
  const surnames=[...family],first=[...given];
  const take=pool=>pool.splice(Math.floor(rng()*pool.length),1)[0];
  return Array.from({length:Math.min(count,given.length)},()=>take(first)+' '+take(surnames));
}
