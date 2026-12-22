import { Component } from "@angular/core";
import { Store } from "@ngrx/store";
import { map, take } from "rxjs";
import { selectCurrentDataset } from "state-management/selectors/datasets.selectors";

@Component({
  selector: "app-empiar-workflow",
  templateUrl: "./empiar-workflow.component.html",
  styleUrls: ["../deposition-dialog.scss"],
  standalone: false,
})
export class EmpiarWorkflowComponent {
  readonly steps = ["Download metadata file"];

  readonly hasMetadata$ = this.store
    .select(selectCurrentDataset)
    .pipe(
      map(
        (dataset) =>
          Object.keys(dataset?.scientificMetadata ?? {}).length > 0,
      ),
    );

  constructor(private store: Store) {}

  downloadMetadata(): void {
    this.store
      .select(selectCurrentDataset)
      .pipe(take(1))
      .subscribe((dataset) => {
        console.log(dataset?.scientificMetadata);
        if (dataset?.scientificMetadata){
          console.log("metadata yes")
        } else {
          console.log("metadata no")
        }
      });
  }
}
