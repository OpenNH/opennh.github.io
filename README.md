# OpenNH

Every New Hampshire town in 3D. Pick a town, change a road, a sidewalk or a building, and see what it does to the property tax.

Open it at **https://opennh.github.io**

## Where the data comes from

- Town lines, lots and road lines: NH GRANIT and the NH Department of Transportation. Lot data: NH Department of Revenue Administration and Axiomatic, Inc.
- Assessed values: NH GRANIT and NH Department of Revenue Administration, statewide parcel file. For planning only, not for legal use. In 41 towns the values are clearly old, so the page raises them all by the same share and calls them estimates. In 42 more it cannot tell, so it shows them untouched with a caution.
- Zoning: New Hampshire Zoning Atlas, Center for Ethics in Society at Saint Anselm College, as of June 1, 2023. For information only. The town's own ordinance decides.
- Town spending: U.S. Census Bureau, Census of Governments and Annual Survey, 2022 to 2024, only where the town reported it. Home counts: 2020 Census. Cost per student: NH Department of Education, 2023-24.
- Tax rates and values: NH Department of Revenue Administration, 2025 Municipal Tax Rates.
- Building outlines: FEMA USA Structures, © OpenStreetMap contributors, and Microsoft US Building Footprints. The combined building files (`buildings.json`) are offered under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Building heights: University of New Hampshire lidar height map.
- Ground height: U.S. Geological Survey. Air photos: USDA.
- Water, parks, paths, driveways, bridges and sidewalks: © OpenStreetMap contributors, Open Database License.

## What to know

- Costs are rough planning figures, not bids. Building values and town service costs start from the town's own figures, or from other New Hampshire towns where it has too few buildings to go by. Each one says which. Road and sidewalk costs are not town figures.
- Traffic is not modeled.
- Wall colors, windows and tree types are made up. Lot lines are for looking, not for legal use.
- Where towns share a school district, the school part of the tax is left out.
- Nothing you type on the page is saved or sent. The report button gives GitHub only the town and a spot on the map.

This repository holds the finished page. The source code, and how to help, are at [OpenNH/opennh](https://github.com/OpenNH/opennh). The town files are in the `nh-1`, `nh-2` and following repositories.

The code is under the [GNU Affero General Public License, version 3](https://github.com/OpenNH/opennh/blob/main/LICENSE).
