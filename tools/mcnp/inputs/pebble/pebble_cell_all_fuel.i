Pebble bed unit cell (BCC, reflected), all pebbles fuelled, 293 K
c Coffee & Criticality MCNP set. Deck: pebble/pebble_cell_all_fuel
c Teaching model built from public benchmark data. Not a design basis,
c not a licensing or criticality-safety calculation. See README.md.
c META reactor=pebble
c META scale=cell
c META fuel_fraction=1.0
c META histories=20000x130
c ---------------------------------------------------------------- cells
c u1: TRISO particle
1 1 -10.4 -1 u=1 imp:n=1 tmp=2.5300e-08
2 2 -1.1 1 -2 u=1 imp:n=1 tmp=2.5300e-08
3 2 -1.9 2 -3 u=1 imp:n=1 tmp=2.5300e-08
4 3 -3.18 3 -4 u=1 imp:n=1 tmp=2.5300e-08
5 2 -1.9 4 -5 u=1 imp:n=1 tmp=2.5300e-08
6 2 -1.73 5 u=1 imp:n=1 tmp=2.5300e-08
c u2: cubic TRISO lattice, pitch 0.1988 cm
7 0 -6 7 -8 9 -10 11 u=2 lat=1 imp:n=1 fill=1
c u3: fuelled pebble
8 0 -12 u=3 imp:n=1 fill=2
9 2 -1.73 12 -13 u=3 imp:n=1 tmp=2.5300e-08
10 4 -1.785000e-04 13 u=3 imp:n=1 tmp=2.5300e-08
c u4: BCC cell, a = 7.1843 cm, all fuel
11 0 -13 u=4 imp:n=1 fill=3
12 0 -14 u=4 imp:n=1 fill=3 (-3.592148 -3.592148 -3.592148)
13 0 -15 u=4 imp:n=1 fill=3 (-3.592148 -3.592148 3.592148)
14 0 -16 u=4 imp:n=1 fill=3 (-3.592148 3.592148 -3.592148)
15 0 -17 u=4 imp:n=1 fill=3 (-3.592148 3.592148 3.592148)
16 0 -18 u=4 imp:n=1 fill=3 (3.592148 -3.592148 -3.592148)
17 0 -19 u=4 imp:n=1 fill=3 (3.592148 -3.592148 3.592148)
18 0 -20 u=4 imp:n=1 fill=3 (3.592148 3.592148 -3.592148)
19 0 -21 u=4 imp:n=1 fill=3 (3.592148 3.592148 3.592148)
20 4 -1.785000e-04 13 14 15 16 17 18 19 20 21 u=4 imp:n=1 tmp=2.5300e-08
c reflected BCC cell
21 0 -22 23 -24 25 -26 27 imp:n=1 fill=4
c outside
22 0 22 : -23 : 24 : -25 : 26 : -27 imp:n=0

1 so 0.025
2 so 0.034
3 so 0.038
4 so 0.0415
5 so 0.0455
6 px 0.099381
7 px -0.099381
8 py 0.099381
9 py -0.099381
10 pz 0.099381
11 pz -0.099381
12 so 2.5
13 so 3
14 s -3.592148 -3.592148 -3.592148 3
15 s -3.592148 -3.592148 3.592148 3
16 s -3.592148 3.592148 -3.592148 3
17 s -3.592148 3.592148 3.592148 3
18 s 3.592148 -3.592148 -3.592148 3
19 s 3.592148 -3.592148 3.592148 3
20 s 3.592148 3.592148 -3.592148 3
21 s 3.592148 3.592148 3.592148 3
*22 px 3.592148
*23 px -3.592148
*24 py 3.592148
*25 py -3.592148
*26 pz 3.592148
*27 pz -3.592148

c ------------------------------------------------------------ materials
c m1: UO2 kernel, 17 wt%, 294 K
m1 8016.80c 6.664133e-01 8017.80c 2.533333e-04 92234.80c 5.118477e-04 92235.80c
     5.726557e-02 92238.80c 2.755559e-01
c m2: porous carbon buffer, 294 K
m2 6000.80c 1.000000e+00
mt2 grph.20t
c m3: silicon carbide, 294 K
m3 6000.80c 5.000000e-01 14028.80c 4.611150e-01 14029.80c 2.342500e-02 14030.80c
     1.546000e-02
c m4: helium, 294 K
m4 2004.80c 1.000000e+00
c --------------------------------------------------------- run control
kcode 20000 1 30 130
ksrc 0 0 0
fc4 flux spectrum in UO2 kernels
f4:n 1
e4 1e-11 98ilog 20
sd4 1
fc14 flux spectrum in pebble matrix
f14:n 6
e14 1e-11 98ilog 20
sd14 1
prdmp 2j 1
