// Deterministic decorative quotes. No balances or trades.
export function marketPrices(t){
  const tick=Math.floor(t/3);
  return ['Iron ore','Copper','Lithium'].map((name,i)=>{
    const quote=n=>Math.round(100*([115,411,802][i]+Math.sin(n*.7+i)*4+Math.cos(n*1.5-i)*2))/100;
    const points=Array.from({length:10},(_,j)=>quote(tick+j-9));
    return {name,points,value:points[9].toFixed(2),up:points[9]>=points[8]};
  });
}
