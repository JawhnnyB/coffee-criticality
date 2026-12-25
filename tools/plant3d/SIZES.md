# Sizes for the four plants, and where each one is published

Read out of the documents on 24 December 2026 by a web reader that summarizes pages. Open the document and check a number before it goes in a plant file. "Find" means nobody has looked it up yet.

## PWR, done (`plants/pwr.py` has every size with its source)

- NRC, Westinghouse Technology Systems Manual 3.2: https://www.nrc.gov/docs/ML1122/ML11223A213.pdf
- Westinghouse, *The Westinghouse Pressurized Water Reactor Nuclear Power Plant*, tables 3.1-1, 3.3-1, 3.4-1, 3.5-1
- Pipe inside sizes agree in a third: Comanche Peak FSAR chapter 5, https://www.nrc.gov/docs/ML1618/ML16180A433.pdf

## BWR, done: a Mark I plant like Peach Bottom, which the game's core is built on (`plants/bwr.py`)

Read from the documents themselves on 25 December 2026.

| What | Size | Source |
|---|---|---|
| Drywell ball | 67 ft 0 in across, that section 58 ft 4 3/8 in high | Peach Bottom UFSAR, table M.3.1: https://www.nrc.gov/docs/ML2317/ML23173A038.pdf |
| Drywell knuckle | 5 ft 10 3/8 in high | same |
| Drywell cylinder | 38 ft 6 in to 32 ft 4 in across, 34 ft 2 1/4 in high | same |
| Drywell head | 32 ft 4 1/16 in across, 6 ft 9 7/8 in straight and 8 ft 2 3/16 in dished | same |
| Torus | 111 ft 6 in ring, 31 ft 0 in tube, inside, on 16 pairs of columns | same |
| Vents to the torus | 8, each 6 ft 9 in inside | same |
| Downcomers in the torus | 96, 1 ft 11 5/8 in inside, ends 4 ft under water | same |
| Vent header | 4 ft 10 in across | Peach Bottom UFSAR 5.2.3.3: https://www.nrc.gov/docs/ML2311/ML23110A257.pdf |
| Water in the torus | 122,900 to 127,300 cu ft. The middle of that is 14.8 ft deep, worked out in `_depth` | same, table 5.2.1 |
| Vessel | 251 in inside, shell 6 7/16 in thick, 764 bundles | NRC course R-304B: https://www.nrc.gov/docs/ml0230/ml023040322.pdf. The license renewal application says 251 in for Peach Bottom |
| Nozzle heights above vessel zero | Recirculation outlet 13 ft 5 1/2 in, inlet 15 ft 1 in, feedwater 41 ft 6 1/2 in, steam 54 ft 10 1/2 in | Peach Bottom UFSAR appendix K, exhibit III, page K.III-9: https://www.nrc.gov/docs/ML2311/ML23110A248.pdf |
| Nozzles | 2 of 28 in, 10 of 12 in, 6 feedwater of 12 in, 4 steam of 26 in, 185 rod drives | same |
| Flange and skirt | Flange 139 5/8 in radius, skirt 113 3/4 in inside radius | same, pages K.III-17 and 20 |
| Top of the fuel | 360 in above vessel zero | NRC course R-304B |
| Recirculation | 28 in suction and discharge, 22 in manifold, 12 in risers, 20 jet pumps, throat 8.18 in, diffuser 19.0 in | Peach Bottom UFSAR table 4.3.1: https://www.nrc.gov/docs/ML2317/ML23172A270.pdf |
| Core shroud | 207 1/8 in outside, 2 in thick | Peach Bottom license renewal, section 4.2: https://www.nrc.gov/docs/ML1819/ML18193A773.pdf |
| Rod drives | Guide tubes 11 in across and 13 ft long, housings 14 ft | GE manual 2.1: https://www.nrc.gov/docs/ML1127/ML11271A022.pdf |

Peach Bottom's own table 4.2.2 leaves the vessel's height out as security-related, so the height of the flange is placed. Nobody should fill it in from a guess.

## Pebble bed: HTR-10, like the owner's runs

| What | Size | Source |
|---|---|---|
| Reactor vessel | 4.2 m inside, 11.1 m tall | IAEA-TECDOC-1382 part 2: https://www-pub.iaea.org/MTCD/Publications/PDF/te_1382_web/TE_1382_Part2.pdf |
| Steam generator vessel | 2.5 m inside, about 11.3 m tall | same |
| Core | 1.8 m across, 1.97 m mean height, 1.0 m side reflector | same |
| Hot gas duct | A 900 mm hole in the vessel wall. Its length and the hot pipe's size were not found: placed | same |
| Helium | 250 °C in, 700 °C out | same, table 4-1 |
| Steam and feedwater | 440 °C and 104 °C | same, table 4-1 |
| Heights and radii in the graphite: cone, outlet tube (0.5 m), hot and cold chambers, brick | Read off the drawing's own numbers | same, figure 4.10 |
| Helium channels | 20, 80 mm across, 1.446 m out | same, page 241 |
| Control rods and absorber balls | 10 rods 1.021 m out, 7 ball units 0.986 m out | same, table 4-1 and figure 4.7 |
| Steam generator | 30 bundles of coiled tube round a center tube. 92 turns in each tube | same, section 4.1.1.7 |

The two vessels stand side by side. Helium goes up channels in the side reflector, turns at the top, comes down through the pebbles, and leaves at the bottom through the middle of the duct. Cool helium comes back in the ring round it. The blower sits on top of the steam generator vessel.

## Molten salt: the MSRE, like the owner's runs

| What | Size | Source |
|---|---|---|
| Reactor vessel | About 5 ft across, 8 ft tall | ORNL slides: https://msrworkshop.ornl.gov/wp-content/uploads/2017/10/presentation-session-3-Greenwood.pdf |
| Reactor vessel, exactly | 58 in inside, 59-1/8 in outside, 100-3/4 in to the outlet nozzle | ORNL-TM-728, MSRE Design and Operations Report, Part I, table 5.2: https://media.githubusercontent.com/media/openmsr/msr-archive/master/docs/ORNL-TM-0728.pdf |
| Core can | 68 in tall | same, table 5.2 |
| Salt pipes | 5 in sched 40. Pump inlet 8 in | same, tables 5.2 and 5.5 |
| Pump bowl, and the pump with its motor | 36 in across, 15 in high. 8.6 ft over all | same, table 5.5 |
| Overflow tank | A ring, 30 in outside, 18 in inside, 27-3/4 in high | same, section 5.4.7 |
| Heat exchanger | 16 in across, 8 ft 3 in long, 159 U-tubes of 1/2 in | same, page 163 and table 5.9 |
| Drain tanks | Two of 50 in by 86 in with 32 thimbles. A flush tank 2 in shorter | same, tables 6.1 and 6.3 |
| Freeze valve | The 1-1/2 in drain pipe pressed flat for about 2 in. Melts in about 5 minutes | same, section 5.6.5 |
| Radiator | 120 tubes of 3/4 in, 12 high and 10 deep. Doors 8 ft by 11 ft | same, table 8.2 and section 8.4 |
| Coolant drain tank | 40 in by 78 in | same, table 9.1 |
| Reactor cell (not drawn) | 24 ft across, 33 ft high | same, section 4.3.1 |

The fuel loop: reactor vessel, fuel pump, the shell side of the heat exchanger, and back to the vessel. The coolant salt loop: heat exchanger tubes, coolant pump, radiator. The drain tanks sit lowest, behind a freeze valve.
