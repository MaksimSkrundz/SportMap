<?php
declare(strict_types=1);

$showFooter = $showFooter ?? true;
$scripts = $scripts ?? [];
?>
    <?php if ($showFooter): ?>
        <footer class="footer">
            <span class="footer__name">Найди партнёра · Гродно</span>
            <span class="footer__note">Учебный проект</span>
        </footer>
    <?php endif; ?>
</div>

<?php require __DIR__ . '/auth-dialog.php'; ?>

<script src="<?= asset('js/toast.js') ?>"></script>
<script src="<?= asset('js/nav.js') ?>"></script>
<?php foreach ($scripts as $script): ?>
    <script src="<?= asset($script) ?>"></script>
<?php endforeach; ?>
<script src="<?= asset('js/auth-dialog.js') ?>"></script>
</body>
</html>
