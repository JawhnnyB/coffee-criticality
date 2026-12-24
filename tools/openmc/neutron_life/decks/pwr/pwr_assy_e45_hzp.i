PWR 17x17 assembly, 4.5 wt%, hot zero power, 975 ppm
c Coffee & Criticality MCNP set. Deck: pwr/pwr_assy_e45_hzp
c Teaching model built from public benchmark data. Not a design basis,
c not a licensing or criticality-safety calculation. See README.md.
c META reactor=pwr
c META scale=assembly
c META enrichment=4.5
c META rodded=0
c META state=hot zero power
c META ppm=975.0
c META histories=20000x190
c ---------------------------------------------------------------- cells
c u2: fuel pin 4.5 %
1 1 -10.257 -1 u=2 imp:n=1 tmp=4.8688e-08
2 2 -0.0015 1 -2 u=2 imp:n=1 tmp=4.8688e-08
3 3 -6.55 2 -3 u=2 imp:n=1 tmp=4.8688e-08
4 4 -0.7405 3 u=2 imp:n=1 tmp=4.8688e-08
c u3: empty guide tube
5 4 -0.7405 -4 u=3 imp:n=1 tmp=4.8688e-08
6 3 -6.55 4 -5 u=3 imp:n=1 tmp=4.8688e-08
7 4 -0.7405 5 u=3 imp:n=1 tmp=4.8688e-08
c u1: 17x17 pin lattice, 4.5 %
8 0 -9 10 -11 12 u=1 lat=1 imp:n=1 fill=-8:8 -8:8 0:0 2 38r 3 2 2 3 2 2 3 2 7r 3
     2 8r 3 2 21r 3 2 2 3 2 2 3 2 2 3 2 2 3 2 37r 3 2 2 3 2 2 3 2 2 3 2 2 3 2
     37r 3 2 2 3 2 2 3 2 2 3 2 2 3 2 21r 3 2 8r 3 2 7r 3 2 2 3 2 2 3 2 38r
c u4: assembly container
9 0 -13 14 -15 16 u=4 imp:n=1 fill=1
10 4 -0.7405 13 : -14 : 15 : -16 u=4 imp:n=1 tmp=4.8688e-08
c reflected assembly
11 0 -17 18 -19 20 -21 22 imp:n=1 fill=4
c outside
12 0 17 : -18 : 19 : -20 : 21 : -22 imp:n=0

1 cz 0.39218
2 cz 0.40005
3 cz 0.4572
4 cz 0.56134
5 cz 0.60198
6 cz 0.38227
7 cz 0.38608
8 cz 0.48387
9 px 0.63
10 px -0.63
11 py 0.63
12 py -0.63
13 px 10.71
14 px -10.71
15 py 10.71
16 py -10.71
*17 px 10.75
*18 px -10.75
*19 py 10.75
*20 py -10.75
*21 pz 10
*22 pz -10

c ------------------------------------------------------------ materials
c m1: UO2 4.5 wt%, 565 K
m1 8016.81c 6.664133e-01 8017.81c 2.533333e-04 92234.81c 1.357082e-04 92235.81c
     1.518305e-02 92238.81c 3.180146e-01
c m2: helium fill gas, 565 K
m2 2004.81c 1.000000e+00
c m3: Zircaloy-4, 565 K
m3 8016.81c 5.705565e-04 8017.81c 2.168939e-07 24050.81c 7.629125e-05 24052.81c
     1.471201e-03 24053.81c 1.668224e-04 24054.81c 4.152562e-05 26054.81c
     2.006663e-04 26056.81c 3.150031e-03 26057.81c 7.274796e-05 26058.81c
     9.681418e-06 40090.81c 5.057991e-01 40091.81c 1.103026e-01 40092.81c
     1.685997e-01 40094.81c 1.708608e-01 40096.81c 2.752648e-02 50112.81c
     1.081703e-04 50114.81c 7.360041e-05 50115.81c 3.791536e-05 50116.81c
     1.621439e-03 50117.81c 8.564411e-04 50118.81c 2.700912e-03 50119.81c
     9.579205e-04 50120.81c 3.633184e-03 50122.81c 5.163180e-04 50124.81c
     6.456763e-04
c m4: water, 975 ppm B, 565 K
m4 1001.81c 6.663055e-01 5010.81c 1.077939e-04 5011.81c 4.338841e-04 8016.81c
     3.330262e-01 8017.81c 1.265981e-04
mt4 lwtr.25t
c --------------------------------------------------------- run control
kcode 20000 1 40 190
ksrc 1.26 0 0 -1.26 0 0 0 1.26 0 0 -1.26 0 -8.82 8.82 0 8.82 -8.82 0 8.82 8.82 0
     -8.82 -8.82 0
fc4 flux spectrum in fuel
f4:n 1
e4 1e-11 98ilog 20
sd4 1
fc14 flux spectrum in water around fuel
f14:n 4
e14 1e-11 98ilog 20
sd14 1
fc24 pin fission rate map
fmesh24:n geom=xyz origin=-10.71 -10.71 -10 imesh=10.71 iints=17 jmesh=10.71
     jints=17 kmesh=10 kints=1
fm24 -1 0 -6
prdmp 2j 1
