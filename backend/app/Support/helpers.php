<?php

if (! function_exists('featureEnabled')) {
    /**
     * Check whether a Level 1 feature flag is enabled.
     */
    function featureEnabled(string $key, bool $default = false): bool
    {
        return (bool) config("features.{$key}", $default);
    }
}
