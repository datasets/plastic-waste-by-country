# Fact check: plastic-waste-by-country

Everything below is recomputed from `data/*.csv` (and `archive/DF_*.csv` for the source values). Values are million tonnes unless stated.

World (`region_code=W`), `scenario` in historical / baseline / global-ambition:

- Use 1990: 129.887; 2019: 459.746 (3.54 times).
- Waste total 2000: 156.172; 2019: 353.291; baseline 2060: 1,014.144; global-ambition 2060: 679.469.
- 2019 shares of 353.291: recycled 32.829 (9.3%), incinerated 67.295 (19.0%), landfilled 173.837 (49.2%), mismanaged or littered 79.330 (22.5%). Collected for recycling 54.578 (15.4%). 2000 recycled share 3.7%.
- Baseline 2060 shares: recycled 17.3%, mismanaged 15.0%. Global Ambition 2060: recycled 58.8% (399.8), mismanaged or littered 6.1.
- Leakage 2019 (baseline row): total 22.062, macro 19.378, micro 2.684; leakage to water 6.096; transport to oceans 1.661; stock rivers and lakes 109.437; stock oceans 30.409. Estimates file: leakage from mismanaged and littered waste 1990: 4.917, 2019: 19.177.
- Baseline 2060: leakage total 44.153, macro 38.365; Global Ambition 2060: total 6.441, macro 1.174 (micro 5.267).

Regions 2019 (`regions-2019.csv`): mismanaged or littered total 79.330; China 17.702, Other Asia 11.454, Other Africa 10.336 (sum 39.49, 49.8% of the total); Other Africa share 63.6%; United States 3.6%.

Check the source: World use agrees within rounding with the sum of the regions (`build.mjs` asserts it); OECD's own 2019 World waste total (baseline file) 353.2911 agrees with the sum of the 15 regions within rounding.
