import { Component } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { Store } from "@ngrx/store";
import { combineLatest, map } from "rxjs";
import { selectCurrentDatasetDepositionAccess } from "state-management/selectors/datasets.selectors";

@Component({
  selector: "app-deposition",
  templateUrl: "./deposition.component.html",
  standalone: false,
})
export class DepositionComponent {
  datasetAccess$ = combineLatest([
    this.route.parent.paramMap,
    this.store.select(selectCurrentDatasetDepositionAccess),
  ]).pipe(
    map(([params, access]) =>
      access?.pid === params.get("id") ? access : null,
    ),
  );

  constructor(
    private route: ActivatedRoute,
    private store: Store,
  ) {}
}
