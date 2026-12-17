odoo.define("certificate_planer.StaticListNaturalSort", function (require) {
    "use strict";

    const BasicModel = require("web.BasicModel");
    const utils = require("web.utils");

    const naturalCollator = new Intl.Collator(undefined, {numeric: true, sensitivity: "base"});

    /**
     * One2many lists in form views are sorted in the browser by comparing many2one
     * display names as plain strings ("Issue 10-0" < "Issue 4-0"). For certificate
     * planner models, sort many2one columns naturally instead ("Issue 4-0" < "Issue 10-0").
     */
    BasicModel.include({
        _sortList: function (list) {
            const sortsManyToOne = (list.orderedBy || []).some(
                (order) => list.fields[order.name] && list.fields[order.name].type === "many2one"
            );
            if (
                !list.static ||
                list.orderedResIDs ||
                !sortsManyToOne ||
                !list.model.startsWith("certificate_planer.")
            ) {
                return this._super.apply(this, arguments);
            }

            const getSortValue = (resId, order) => {
                const record = this.localData[list._cache[resId]];
                if (!record) {
                    return "";
                }
                const value = Object.assign({}, record.data, record._changes)[order.name];
                if (list.fields[order.name].type === "many2one") {
                    return value ? this.localData[value].data.display_name || "" : "";
                }
                return value === undefined || value === false ? "" : value;
            };

            utils.stableSort(list.res_ids, (resId1, resId2) => {
                for (const order of list.orderedBy) {
                    const value1 = getSortValue(resId1, order);
                    const value2 = getSortValue(resId2, order);
                    let result = 0;
                    if (typeof value1 === "string" && typeof value2 === "string") {
                        result = naturalCollator.compare(value1, value2);
                    } else if (value1 < value2) {
                        result = -1;
                    } else if (value1 > value2) {
                        result = 1;
                    }
                    if (result) {
                        return order.asc ? result : -result;
                    }
                }
                return 0;
            });
            this._setDataInRange(list);
        },
    });
});
