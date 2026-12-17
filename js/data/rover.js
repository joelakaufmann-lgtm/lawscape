// Bobby is the same witness in both deposition modes and on the depot floor.
export const QUICKSHIP = 'QuickShip Logistics, LLC';
export const BOBBY_BENSON = {
  name:'Bobby “Big Rig” Benson', role:'Rover Driver',
  look:{robotCrew:'bobby',workwear:'freight',suit:'#415263',shirt:'#5d3c34',hat:'cap',boots:true,silhouette:'relaxed'},
};

export const ROVER_CREW = {
  driver:{
    id:'benson_defend', ...BOBBY_BENSON, name:BOBBY_BENSON.name+' · '+BOBBY_BENSON.role,
    x:6,y:3,facing:-1,icon:'dot',talk:'rover_driver',
    line:'No tunnel yet? That’s my route. I drive rovers between pods for '+QUICKSHIP+'.',
    topics:[
      ['What’s on the rover today?', 'Two new teeth for a digger named Spade and one very small box of peaches. Mara Calder runs the Data Center and keeps the diggers working. The peaches are for her.'],
      ['What’s in your headphones?', 'Bobby’s Packet Run. I sampled the dispatch keyboard for the beat. A little lo-fi techno makes the long haul to Greenhouse Pod fly by.'],
      ['Why “Big Rig”?', 'I drove trucks back on Earth. If you’re here about Sandoval, save those questions for my deposition in the firm’s conference room.'],
    ],
  },
  supervisor:{
    id:'mara_calder',name:'Mara Calder · Data Center Supervisor',role:'Data Center Supervisor',
    x:6,y:13,facing:1,icon:'dot',talk:'mining_crew',
    look:{robotCrew:'mara',workwear:'mining',suit:'#bf5425',shirt:'#243e4a',hardHat:true,boots:true},
    line:'I supervise the Juris Data Center. I keep the servers cool and the backup power ready. I also send the mining crew their routes from here.',
    topics:[
      ['How does the crew terraform Mars?', 'Spade cuts shallow channels in the ice field. Rill follows with a meltwater pipe. We’re turning a patch of dust at Greenhouse Pod into our first orchard.'],
      ['Check the shift log', 'Spade is down two teeth. I called Bobby at the Shipping Depot. Until we have a tunnel, he’s the only one who can get the spares out here before sundown.'],
    ],
  },
};
