import { roomById } from "./model";

// Axis, origin on plan, length, height, wall/opening type and associated room.
type Run = ["x"|"z",number,number,number,number,"wall"|"window"|"pass"|"inner",string];
const h = roomById("estar").alto, low = roomById("cocina").alto;
export const runs: Run[] = [
  ["x",0,.095,5.13,h,"wall","estar"],
  ["x",5.13,.095,1.34,h,"pass","estar"],
  ["x",6.47,.095,1.13,h,"wall","estar"],
  ["z",.095,.19,4.62,h,"wall","estar"],
  ["x",0,4.905,1.45,h,"wall","estar"],
  ["x",1.45,4.905,5.57,h,"window","estar"],
  ["x",7.02,4.905,.58,h,"wall","estar"],
  ["z",7.6,.19,1.4,h,"inner","estar"],
  ["z",7.6,1.59,2.06,h,"pass","cocina"],
  ["z",7.6,3.65,.37,h,"inner","estar"],
  ["z",7.6,4.02,.79,h,"pass","dormitorio"],
  ["x",7.6,.095,4,low,"wall","cocina"],
  ["z",11.505,.19,1.72,low,"wall","cocina"],
  ["z",11.505,1.91,1.62,low,"window","cocina"],
  ["z",11.505,3.53,5.78,low,"wall","dormitorio"],
  ["x",7.695,3.905,3.715,low,"inner","dormitorio"],
  ["z",7.695,4.81,1.05,low,"wall","dormitorio"],
  ["z",7.695,5.86,2.76,low,"window","dormitorio"],
  ["z",7.695,8.62,.69,low,"wall","dormitorio"],
  ["x",7.6,9.405,.37,low,"wall","dormitorio"],
  ["x",7.97,9.405,2.41,low,"window","dormitorio"],
  ["x",10.38,9.405,1.22,low,"wall","dormitorio"],
];
