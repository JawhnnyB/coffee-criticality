PWR pin cell, UO2 3.1 wt%, hot zero power, 975 ppm
c Coffee & Criticality MCNP set. Deck: pwr/pwr_pin_e31_hzp
c Teaching model built from public benchmark data. Not a design basis,
c not a licensing or criticality-safety calculation. See README.md.
c META reactor=pwr
c META scale=pin
c META enrichment=3.1
c META state=hot zero power
c META ppm=975.0
c META histories=20000x130
c ---------------------------------------------------------------- cells
c fuel
1 1 -10.257 -1 -8 9 imp:n=1 tmp=4.8688e-08
2 2 -0.0015 1 -2 -8 9 imp:n=1 tmp=4.8688e-08
3 3 -6.55 2 -3 -8 9 imp:n=1 tmp=4.8688e-08
4 4 -0.7405 3 -4 5 -6 7 -8 9 imp:n=1 tmp=4.8688e-08
c outside
5 0 4 : -5 : 6 : -7 : 8 : -9 imp:n=0

1 cz 0.39218
2 cz 0.40005
3 cz 0.4572
*4 px 0.63
*5 px -0.63
*6 py 0.63
*7 py -0.63
*8 pz 10
*9 pz -10

c ------------------------------------------------------------ materials
c m1: UO2 3.1 wt%, 565 K
m1 8016.81c 6.664133e-01 8017.81c 2.533333e-04 92234.81c 9.350481e-05 92235.81c
     1.046133e-02 92238.81c 3.227785e-01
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
kcode 20000 1 30 130
ksrc 0 0 0
fc4 flux spectrum in fuel
f4:n 1
e4 1e-11 98ilog 20
sd4 1
fc14 flux spectrum in water
f14:n 4
e14 1e-11 98ilog 20
sd14 1
prdmp 2j 1
