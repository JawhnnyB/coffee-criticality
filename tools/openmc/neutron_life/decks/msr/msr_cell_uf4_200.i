MSR unit cell (one stringer, reflected), 2.00 mol % UF4, 911 K
c Coffee & Criticality MCNP set. Deck: msr/msr_cell_uf4_200
c Teaching model built from public benchmark data. Not a design basis,
c not a licensing or criticality-safety calculation. See README.md.
c META reactor=msr
c META scale=cell
c META uf4=0.02
c META t_salt=911.0
c META t_graph=911.0
c META histories=20000x130
c ---------------------------------------------------------------- cells
c u1: graphite stringer
1 1 -1.86 9 -10 ((-1 2 -5 6) : (1 (7 : -8)) : (-2 (7 : -8)) : (5 ((3 -1) : (-4
     2))) : (-6 ((3 -1) : (-4 2)))) u=1 imp:n=1 tmp=7.8504e-08
2 2 -2.456148 -9 : 10 : (1 -7 8) : (-2 -7 8) : (5 -3 4) : (-6 -3 4) u=1 imp:n=1
     tmp=7.8504e-08
c reflected stringer
3 0 -11 12 -13 14 -15 16 imp:n=1 fill=1
c outside
4 0 11 : -12 : 13 : -14 : 15 : -16 imp:n=0

1 px 2.032
2 px -2.032
3 px 1.524
4 px -1.524
5 py 2.032
6 py -2.032
7 py 1.524
8 py -1.524
9 pz 0
10 pz 162.56
*11 px 2.54
*12 px -2.54
*13 py 2.54
*14 py -2.54
*15 pz 90
*16 pz 70

c ------------------------------------------------------------ materials
c m1: graphite (CGB), 911 K
m1 6000.82c 1.000000e+00
mt1 grph.26t
c m2: fuel salt, 2.00 mol % UF4, U 19.75 %, 911 K
m2 3006.82c 1.277489e-05 3007.82c 2.554850e-01 4009.82c 1.163535e-01 9019.82c
     6.001599e-01 40090.82c 1.028589e-02 40091.82c 2.243103e-03 40092.82c
     3.428629e-03 40094.82c 3.474610e-03 40096.82c 5.597761e-04 92234.82c
     1.426075e-05 92235.82c 1.595494e-03 92238.82c 6.387047e-03
c --------------------------------------------------------- run control
kcode 20000 1 30 130
ksrc 2.29 0 80 -2.29 0 80 0 2.29 80
fc4 flux spectrum in fuel salt
f4:n 2
e4 1e-11 98ilog 20
sd4 1
fc14 flux spectrum in graphite
f14:n 1
e14 1e-11 98ilog 20
sd14 1
prdmp 2j 1
