<?php

use PHPUnit\Framework\TestCase;

// inc/data.php: small helpers that turn admin text into what the templates show.
final class TextHelpersTest extends TestCase
{
    public function test_join_list_reads_like_a_sentence(): void
    {
        $this->assertSame('', gs_join_list([]));
        $this->assertSame('Escondido', gs_join_list(['Escondido']));
        $this->assertSame('Escondido and Temecula', gs_join_list(['Escondido', 'Temecula']));
        $this->assertSame('Escondido, Murrieta and Temecula', gs_join_list(['Escondido', 'Murrieta', 'Temecula']));
    }

    public function test_join_list_ignores_array_keys(): void
    {
        $this->assertSame('A and B', gs_join_list([3 => 'A', 7 => 'B']));
    }

    public function test_lines_splits_a_textarea_and_drops_blanks(): void
    {
        $this->assertSame(['Vacuum station', 'EV charging'], gs_lines("  Vacuum station \r\n\n EV charging\n"));
        $this->assertSame([], gs_lines(null));
        $this->assertSame([], gs_lines(''));
    }

    public function test_tel_keeps_digits_only(): void
    {
        $this->assertSame('tel:7609935550', gs_tel('(760) 993-5550'));
    }

    public function test_number_word_spells_small_counts(): void
    {
        $this->assertSame('five', gs_number_word(5));
        $this->assertSame('twelve', gs_number_word(12));
        $this->assertSame('13', gs_number_word(13));
    }
}
