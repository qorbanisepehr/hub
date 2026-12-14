<?php

namespace App\Providers;

use App\Contracts\BoardMeeting\RegistrySync;
use App\Domains\Ingest\Contracts\FarzinGateway;
use App\Domains\Ingest\IngestRegistry;
use App\Domains\Ingest\Integrations\Farzin\BoardMeeting\FarzinRegistryImport;
use App\Domains\Ingest\Integrations\Farzin\FakeFarzinSource;
use App\Domains\Ingest\Integrations\Farzin\FarzinLetterNormalizer;
use App\Domains\Ingest\Integrations\Farzin\FarzinSessionNormalizer;
use App\Domains\Ingest\Integrations\Farzin\SqlsrvFarzinSource;
use Illuminate\Support\ServiceProvider;
use RuntimeException;

/**
 * Wires the Ingest domain to the outside world.
 *
 * The capability used to be spread across three homes (review B14): the
 * generic pipeline in Domains/Ingest, the Farzin integration in a
 * top-level Integrations/Farzin tree, and the bindings in
 * ExternalGatewayServiceProvider. One capability, one owner — everything
 * Farzin (gateway driver, normalizer registrations, and the BoardMeeting
 * registry sync its projection implements) resolves from here.
 *
 * The seam direction is unchanged: BoardMeeting publishes the
 * RegistrySync port and never knows who binds it; Ingest's Farzin
 * integration consumes BoardMeeting, never the other way around. The
 * Rahkaran/Automation/Bizagi inbox and attendance gateways — a different
 * capability — stay in ExternalGatewayServiceProvider.
 */
final class IngestServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(FarzinGateway::class, function (): FarzinGateway {
            return match ((string) config('integrations.farzin.driver')) {
                'fake' => new FakeFarzinSource,
                'sqlsrv' => new SqlsrvFarzinSource,
                default => throw new RuntimeException(
                    'Unknown FARZIN_DRIVER; supported: fake, sqlsrv.',
                ),
            };
        });

        $this->app->singleton(IngestRegistry::class, function ($app): IngestRegistry {
            $registry = new IngestRegistry;

            $registry->register(
                'farzin',
                'Entity_A4letter',
                $app->make(FarzinLetterNormalizer::class),
            );
            $registry->register(
                'farzin',
                'Entity_heyatModire',
                $app->make(FarzinSessionNormalizer::class),
            );

            return $registry;
        });

        // BoardMeeting publishes this port; the Farzin integration Ingest
        // owns is the implementation currently bound to it.
        $this->app->bind(RegistrySync::class, FarzinRegistryImport::class);
    }
}
