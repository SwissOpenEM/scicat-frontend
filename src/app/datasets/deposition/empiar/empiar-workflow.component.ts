import { HttpHeaders } from "@angular/common/http";
import { Component } from "@angular/core";
import { Store } from "@ngrx/store";
import saveAs from "file-saver";
import { filter, finalize, map, switchMap, take } from "rxjs";
import { Depositor } from "shared/sdk/apis/depositor.service";
import { showMessageAction } from "state-management/actions/user.actions";
import { Message, MessageType } from "state-management/models";
import { selectCurrentDataset } from "state-management/selectors/datasets.selectors";

@Component({
  selector: "app-empiar-workflow",
  templateUrl: "./empiar-workflow.component.html",
  styleUrls: ["../deposition-dialog.scss"],
  standalone: false,
})
export class EmpiarWorkflowComponent {
  readonly steps = ["Download metadata file", "Downloading"];
  activeStep = 0;
  downloading = false;

  readonly hasMetadata$ = this.store
    .select(selectCurrentDataset)
    .pipe(
      map(
        (dataset) => Object.keys(dataset?.scientificMetadata ?? {}).length > 0,
      ),
    );

  constructor(
    private store: Store,
    private depositor: Depositor,
  ) {}

  downloadMetadata(): void {
    this.activeStep = 1;
    this.downloading = true;
    this.store
      .select(selectCurrentDataset)
      .pipe(
        take(1),
        map((dataset) => dataset?.scientificMetadata),
        filter((metadata) => Object.keys(metadata ?? {}).length > 0),
        switchMap((metadata) => this.depositor.downloadMetadata(metadata)),
        finalize(() => (this.downloading = false)),
      )
      .subscribe({
        next: (response) =>
          saveAs(
            response.body,
            this.fileNameFrom(response.headers) ?? "data.cif",
          ),
        error: () => {
          this.activeStep = 0;
          this.store.dispatch(
            showMessageAction({
              message: new Message(
                "Could not download metadata file.",
                MessageType.Error,
                5000,
              ),
            }),
          );
        },
      });
  }

  private fileNameFrom(headers: HttpHeaders): string | undefined {
    const disposition = headers.get("Content-Disposition") ?? "";
    return /filename="?([^";]+)"?/i.exec(disposition)?.[1];
  }
}
