import { timberModels } from './portico.js';
import { STOCK, fortGate, watchtower, weaponRack, smithy } from './stockade.js';
import { HALLS, archway, burner, hall, manorHouse, courtyard } from './courtyard.js';

export const COURT_MATERIALS={ ...STOCK,...HALLS };
export const COURT_MODELS={
  ...timberModels, fortgate:fortGate, tower:watchtower, weapons:weaponRack, smithy,
  archway, incense:burner, temple:hall, manor:manorHouse, escort:courtyard,
};

function court(map,places,bounds) {
  return {map,places,bounds,paints:COURT_MATERIALS,models:COURT_MODELS};
}

export const COURTS = {
  redGate: court('fort',[['fortgate',17.25,-5.4],['tower',9.8,-8],['weapons',8.6,-2.4]],[7.2,-10.6,22.5,-2]),
  redYard: court('fort',[['escort',20,-20]],[15,-24.7,25,-19]),
  redSmith: court('fort',[['smithy',61,38],['weapons',65.8,38.4]],[56.9,33.6,67.1,39]),
  westWatch: court('fort',[['tower',-16,47],['weapons',-18.5,49.3]],[-19.8,44.5,-14,49.6]),
  eastWatch: court('fort',[['tower',96,34.6]],[94,32,98,36.1]),
  highWatch: court('fort',[['tower',83.4,-19]],[81.4,-21.6,85.4,-17.5]),
  passWatch: court('fort',[['tower',104,-12]],[102,-14.6,106,-10.5]),
  templeGate: court('temple',[['archway',0,17.4]],[-5.3,15.3,5.3,19.5]),
  templeHall: court('temple',[['temple',0,-17.6],['incense',0,-14.9],['lampstone',-5.1,-14],
    ['lampstone',5.1,-14]],[-6.6,-22.4,6.6,-13.4]),
  westCourt: court('temple',[['manor',-20,-17],['weapons',-13.7,-13.6]],[-25.99,-22.1,-12.4,-13.2]),
  eastCourt: court('temple',[['manor',20,-17]],[14,-22.1,26,-16]),
  distantHall: court('temple',[['temple',-96,64.7],['incense',-96,67.4],
    ['lampstone',-87,63.2]],[-102.8,59.9,-86.3,68.2]),
  stoneCourt: court('temple',[['pavilion',18,48.6],['lampstone',15.3,49.4]],[14.4,46,20.6,50]),
  scribeCourt: court('temple',[['pavilion',-74.6,41],['lampstone',-81.2,40.5]],[-82,38.4,-71.9,42.3]),
};
