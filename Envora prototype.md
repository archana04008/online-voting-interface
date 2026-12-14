# Envora

Turn assay and water-quality readings into a pollution screening map and report.

Prototype. Readings, thresholds and screening signals are illustrative, not validated or compliance-checked.

## Add your data

Upload a CSV or load the example set of six Hyderabad water sites.

Upload CSV

No data loaded yet.

Required columns (header row):

```
sample_id,location,lat,lon,date,toxicity_inhibition_pct,lead_ug_l,cadmium_ug_l,ph
```

## Sample readings

Screening score = highest of: lead ÷ 10, cadmium ÷ 3, inhibition ÷ 50 (illustrative limits). Below 0.5 Low, below 1 Watch, 1 or more High.

## Hotspot map

Schematic layout from each sample's latitude and longitude. Not a basemap.

## Screening report

### Insight

Load data to see what stands out.