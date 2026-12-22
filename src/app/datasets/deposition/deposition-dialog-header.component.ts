import { Component, Input } from "@angular/core";

@Component({
  selector: "app-deposition-dialog-header",
  templateUrl: "./deposition-dialog-header.component.html",
  styleUrls: ["./deposition-dialog.scss"],
  standalone: false,
})
export class DepositionDialogHeaderComponent {
  @Input({ required: true }) title: string;
  @Input({ required: true }) steps: readonly string[];
  @Input() activeStep = 0;
  @Input() closable = true;
}
