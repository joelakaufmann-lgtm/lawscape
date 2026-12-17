export const cuts=['Classic tie','Slim tie','Bow tie'];
export const fabrics=['Solid','Diagonal stripe','Polka dot','Check'];
export const colors=['Mars red','Navy','Emerald','Saffron','Violet','Ice blue','Rose','Silver','Onyx','Copper'];
export const inks=['#ca334a','#214084','#14805d','#ffbd32','#8959c5','#63d8ef','#ee8bb0','#bbc7cf','#242435','#be703e'];
export const neckwear=cuts.flatMap((cut,i)=>fabrics.flatMap((fabric,j)=>colors.map((color,k)=>({
  id:'tie-'+i+j+k,price:i===2?45:35,slot:'tie',label:[cut,color,fabric].join(' · '),
  note:'Hand finished by Hem. Replaces other neckwear and formalwear.',look:{tie:inks[k],cut:i,fabric:j}
}))));
export function tieDesign(cut,fabric,color){
  return neckwear[(cut*fabrics.length+fabric)*colors.length+color];
}
