// Bobby is the same witness in both deposition modes and on the depot floor.
export const QUICKSHIP = 'QuickShip Logistics, LLC';
export const BOBBY_BENSON = {
  name:'Bobby “Big Rig” Benson', role:'Rover Driver',
  look:{workwear:'freight',suit:'#415263',shirt:'#5d3c34',hat:'cap',boots:true,silhouette:'relaxed',gender:'male',skin:2,hair:1,hairStyle:0,eye:0,facialHair:4},
};

export const ROVER_CREW = {
  driver:{
    id:'benson_defend', ...BOBBY_BENSON, name:BOBBY_BENSON.name+' · '+BOBBY_BENSON.role,
    x:6,y:3,facing:-1,icon:'dot',talk:'rover_driver',
    line:'No tunnel yet? That’s my route. I drive rovers between pods for '+QUICKSHIP+'.',
    topics:[
      ['What’s on the rover today?', 'Two new teeth for a digger named Spade and one very small box of peaches. Mara Calder runs the mining crew from the Data Center. The peaches are for her.'],
      ['Why “Big Rig”?', 'I drove trucks back on Earth. If you’re here about Sandoval, save those questions for my deposition in the firm’s conference room.'],
    ],
  },
  supervisor:{
    id:'mara_calder',name:'Mara Calder · Mining Supervisor',role:'Mining Supervisor',
    x:6,y:13,facing:1,icon:'dot',talk:'mining_crew',
    look:{gender:'female',skin:4,hair:0,hairStyle:10,eye:1,workwear:'mining',suit:'#bf5425',shirt:'#243e4a',hardHat:true,boots:true},
    line:'My robots dig. I decide where. I’m the human supervisor of the robot miners terraforming Mars.',
    topics:[
      ['How does the crew terraform Mars?', 'Spade cuts shallow channels in the ice field. Rill follows with a meltwater pipe. We’re turning a patch of dust at Greenhouse Pod into our first orchard.'],
      ['Check the shift log', 'Spade is down two teeth. I called Bobby at the Shipping Depot. Until we have a tunnel, he’s the only one who can get the spares out here before sundown.'],
    ],
  },
};
