import { Component, OnDestroy, TemplateRef, ViewChild } from "@angular/core";
import { MatDialog, MatDialogRef } from "@angular/material/dialog";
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
export class DepositionComponent implements OnDestroy {
  private dialogRef: MatDialogRef<unknown> | null = null;

  readonly workflows: readonly DepositionWorkflow[] = ["EMPIAR", "OneDep"];

  @ViewChild("workflowDialog")
  workflowDialog: TemplateRef<{ $implicit: DepositionWorkflow }>;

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
    tap(() => this.closeWorkflow()),
  );

  constructor(
    private route: ActivatedRoute,
    private store: Store,
    private dialog: MatDialog,
  ) {}

  openWorkflow(workflow: DepositionWorkflow): void {
    this.closeWorkflow();
    const dialogRef = this.dialog.open(this.workflowDialog, {
      data: workflow,
      width: "auto",
      minWidth: "40%",
      maxWidth: "1400px",
      disableClose: true,
      ariaLabel: `${workflow} workflow`,
    });
    this.dialogRef = dialogRef;
    dialogRef.afterClosed().subscribe(() => {
      if (this.dialogRef === dialogRef) {
        this.dialogRef = null;
      }
    });
  }

  closeWorkflow(): void {
    this.dialogRef?.close();
  }

  ngOnDestroy(): void {
    this.closeWorkflow();
  }
}
