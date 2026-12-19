<script>
  let { value = $bindable(0), min = 0, max = 99, step = 1, suffix = '' } = $props();
</script>

<div class="stepper">
  <button class="icon-btn" type="button" aria-label="weniger" onclick={() => (value = Math.max(min, value - step))}
    >−</button
  >
  <output>{value}{suffix}</output>
  <button class="icon-btn" type="button" aria-label="mehr" onclick={() => (value = Math.min(max, value + step))}
    >+</button
  >
</div>
