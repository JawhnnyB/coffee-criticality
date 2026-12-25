# Sizes for the four plants, and where each one is published

Read out of the documents on 24 December 2026 by a web reader that summarizes pages. Open the document and check a number before it goes in a plant file. "Find" means nobody has looked it up yet.

## PWR, done (`plants/pwr.py` has every size with its source)

- NRC, Westinghouse Technology Systems Manual 3.2: https://www.nrc.gov/docs/ML1122/ML11223A213.pdf
- Westinghouse, *The Westinghouse Pressurized Water Reactor Nuclear Power Plant*, tables 3.1-1, 3.3-1, 3.4-1, 3.5-1
- Pipe inside sizes agree in a third: Comanche Peak FSAR chapter 5, https://www.nrc.gov/docs/ML1618/ML16180A433.pdf

## BWR: a Mark I plant like Peach Bottom, which the game's core is built on

| What | Size | Source |
|---|---|---|
| Drywell ball | 67 ft 0 in across | Peach Bottom UFSAR, table M.3.1: https://www.nrc.gov/docs/ML2317/ML23173A038.pdf |
| Drywell cylinder | 38 ft 6 in to 32 ft 4 in across, 34 ft 2 1/4 in high | same |
| Drywell head | 32 ft 4 1/16 in across, 6 ft 9 7/8 in straight and 8 ft 2 3/16 in dished | same |
| Torus | 111 ft 6 in ring, 31 ft 0 in tube, inside | same |
| Vents to the torus | 8, each 6 ft 9 in inside | same |
| Downcomers in the torus | 96, 1 ft 11 5/8 in inside, ends 4 ft under water | same |
| Recirculation | 2 loops, 28 in suction lines about 180 degrees apart, 5 risers each, 20 jet pumps | GE BWR/4 Technology Manual 2.4: https://www.nrc.gov/docs/ML1125/ML11258A306.pdf |
| Steam lines | 4 | GE manual 2.1: https://www.nrc.gov/docs/ML1127/ML11271A022.pdf |
| Vessel | **Find.** Manual 2.1 describes a smaller one, 218 in inside and 70 ft tall. The game's core reaches 2.75 m from the middle, so it needs Peach Bottom's vessel | Peach Bottom UFSAR chapter 4 |
| Nozzle heights | In that smaller vessel: steam 640 in, feedwater 483 1/2 in, suction 161 1/2 in, inlet 178 1/2 in | manual 2.1 |

The control rod drives are underneath. Steam goes straight to the turbine. There is no steam generator and no pressurizer.

## Pebble bed: HTR-10, like the owner's runs

| What | Size | Source |
|---|---|---|
| Reactor vessel | 4.2 m inside, 11.1 m tall | IAEA-TECDOC-1382 part 2: https://www-pub.iaea.org/MTCD/Publications/PDF/te_1382_web/TE_1382_Part2.pdf |
| Steam generator vessel | 2.5 m inside, about 11.3 m tall | same |
| Core | 1.8 m across, 1.97 m mean height, 1.0 m side reflector | same |
| Hot gas duct | A 900 mm hole in the vessel wall. Length: **find**, or placed | same |
| Helium | 250 °C in, 700 °C out | same |

The two vessels stand side by side. Helium goes up channels in the side reflector, turns at the top, comes down through the pebbles, and leaves at the bottom through the middle of the duct. Cool helium comes back in the ring round it. The blower sits on top of the steam generator vessel.

## Molten salt: the MSRE, like the owner's runs

| What | Size | Source |
|---|---|---|
| Reactor vessel | About 5 ft across, 8 ft tall | ORNL slides: https://msrworkshop.ornl.gov/wp-content/uploads/2017/10/presentation-session-3-Greenwood.pdf |
| Pump bowl, heat exchanger, salt pipe, drain tanks, freeze valve, cell | **Find** | ORNL-TM-728, Description of Reactor Design (1965): https://www.osti.gov/servlets/purl/4034157 |

The fuel loop: reactor vessel, fuel pump, the shell side of the heat exchanger, and back to the vessel. The coolant salt loop: heat exchanger tubes, coolant pump, radiator. The drain tanks sit lowest, behind a freeze valve.
