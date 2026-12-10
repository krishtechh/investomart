<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('im_accounts')) {
            Schema::table('im_accounts', function (Blueprint $table): void {
                if (! Schema::hasColumn('im_accounts', 'preferred_city')) {
                    $table->string('preferred_city', 120)->nullable()->after('company_name');
                }
                if (! Schema::hasColumn('im_accounts', 'location_prompted_at')) {
                    $table->timestamp('location_prompted_at')->nullable()->after('preferred_city');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('im_accounts')) {
            Schema::table('im_accounts', function (Blueprint $table): void {
                $columns = array_values(array_filter([
                    Schema::hasColumn('im_accounts', 'preferred_city') ? 'preferred_city' : null,
                    Schema::hasColumn('im_accounts', 'location_prompted_at') ? 'location_prompted_at' : null,
                ]));
                if ($columns !== []) {
                    $table->dropColumn($columns);
                }
            });
        }
    }
};
