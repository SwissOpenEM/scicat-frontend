import { Component } from "@angular/core";
import { FormControl } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { Store } from "@ngrx/store";
import { combineLatest, distinctUntilChanged, map, tap } from "rxjs";
import { selectCurrentDatasetDepositionAccess } from "state-management/selectors/datasets.selectors";

type DepositionWorkflow = "EMPIAR" | "OneDep";

@Component({
  selector: "app-deposition",
  templateUrl: "./deposition.component.html",
  standalone: false,
})
export class DepositionComponent {
  readonly workflows: readonly DepositionWorkflow[] = ["EMPIAR", "OneDep"];
  readonly workflowChoice = new FormControl<DepositionWorkflow | null>(null);
  activeWorkflow: DepositionWorkflow | null = null;

  datasetAccess$ = combineLatest([
    this.route.parent.paramMap,
    this.store.select(selectCurrentDatasetDepositionAccess),
  ]).pipe(
    map(([params, access]) =>
      access?.pid === params.get("id") ? access : null,
    ),
    distinctUntilChanged(
      (previous, current) =>
        previous?.pid === current?.pid &&
        previous?.canDeposit === current?.canDeposit,
    ),
    tap(() => this.resetWorkflow()),
  );

  constructor(
    private route: ActivatedRoute,
    private store: Store,
  ) {}

  startWorkflow(): void {
    this.activeWorkflow = this.workflowChoice.value;
  }

  resetWorkflow(): void {
    this.activeWorkflow = null;
    this.workflowChoice.reset();
  }
}
