<?php

namespace App\Http\Requests\Wallet;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;

class RequestWithdrawalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isArtist();
    }

    public function rules(): array
    {
        $minAmount = (float) json_decode(
            DB::table('platform_settings')
                ->where('key', 'min_withdrawal_amount')
                ->value('value') ?? '100',
            true
        );

        return [
            'amount'              => ['required', 'numeric', 'min:' . $minAmount],
            'bank_name'           => ['required', 'string', 'max:100'],
            'account_number'      => ['required', 'string', 'max:50'],
            'account_holder_name' => ['required', 'string', 'max:100'],
        ];
    }
}
