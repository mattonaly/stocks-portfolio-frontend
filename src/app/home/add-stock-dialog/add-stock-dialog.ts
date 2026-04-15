import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface AddStockDialogResult {
  name: string;
  shares: number;
}

@Component({
  selector: 'app-add-stock-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  templateUrl: './add-stock-dialog.html',
  styleUrl: './add-stock-dialog.scss',
})
export class AddStockDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<AddStockDialogComponent>);

  protected readonly form = new FormGroup({
    name: new FormControl('', { validators: [Validators.required], nonNullable: true }),
    shares: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, shares } = this.form.getRawValue();
    this.dialogRef.close({ name, shares: shares as number } satisfies AddStockDialogResult);
  }
}
