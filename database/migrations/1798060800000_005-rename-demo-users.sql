-- Up Migration
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM users WHERE username = 'aimar1' AND is_synthetic = true)
     AND NOT EXISTS (SELECT 1 FROM users WHERE username = 'owner') THEN
    UPDATE users
    SET username = 'owner',
        name = 'Pemilik Demo [SINTETIS]',
        updated_at = now()
    WHERE username = 'aimar1' AND is_synthetic = true;
  ELSIF EXISTS (SELECT 1 FROM users WHERE username = 'aimar1' AND is_synthetic = true)
        AND EXISTS (SELECT 1 FROM users WHERE username = 'owner' AND is_synthetic = false) THEN
    RAISE EXCEPTION 'Cannot migrate aimar1 to owner because owner is a non-synthetic account';
  END IF;

  IF EXISTS (SELECT 1 FROM users WHERE username = 'aimar2' AND is_synthetic = true)
     AND NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin') THEN
    UPDATE users
    SET username = 'admin',
        name = 'Admin Demo [SINTETIS]',
        updated_at = now()
    WHERE username = 'aimar2' AND is_synthetic = true;
  ELSIF EXISTS (SELECT 1 FROM users WHERE username = 'aimar2' AND is_synthetic = true)
        AND EXISTS (SELECT 1 FROM users WHERE username = 'admin' AND is_synthetic = false) THEN
    RAISE EXCEPTION 'Cannot migrate aimar2 to admin because admin is a non-synthetic account';
  END IF;

  IF EXISTS (SELECT 1 FROM users WHERE username = 'aimar3' AND is_synthetic = true)
     AND NOT EXISTS (SELECT 1 FROM users WHERE username = 'kasir') THEN
    UPDATE users
    SET username = 'kasir',
        name = 'Kasir Demo [SINTETIS]',
        updated_at = now()
    WHERE username = 'aimar3' AND is_synthetic = true;
  ELSIF EXISTS (SELECT 1 FROM users WHERE username = 'aimar3' AND is_synthetic = true)
        AND EXISTS (SELECT 1 FROM users WHERE username = 'kasir' AND is_synthetic = false) THEN
    RAISE EXCEPTION 'Cannot migrate aimar3 to kasir because kasir is a non-synthetic account';
  END IF;
END
$$;

-- Down Migration
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM users WHERE username = 'owner' AND is_synthetic = true)
     AND NOT EXISTS (SELECT 1 FROM users WHERE username = 'aimar1') THEN
    UPDATE users
    SET username = 'aimar1',
        name = 'Pemilik Demo [SINTETIS]',
        updated_at = now()
    WHERE username = 'owner' AND is_synthetic = true;
  ELSIF EXISTS (SELECT 1 FROM users WHERE username = 'owner' AND is_synthetic = true)
        AND EXISTS (SELECT 1 FROM users WHERE username = 'aimar1' AND is_synthetic = false) THEN
    RAISE EXCEPTION 'Cannot roll back owner to aimar1 because aimar1 is a non-synthetic account';
  END IF;

  IF EXISTS (SELECT 1 FROM users WHERE username = 'admin' AND is_synthetic = true)
     AND NOT EXISTS (SELECT 1 FROM users WHERE username = 'aimar2') THEN
    UPDATE users
    SET username = 'aimar2',
        name = 'Admin Demo [SINTETIS]',
        updated_at = now()
    WHERE username = 'admin' AND is_synthetic = true;
  ELSIF EXISTS (SELECT 1 FROM users WHERE username = 'admin' AND is_synthetic = true)
        AND EXISTS (SELECT 1 FROM users WHERE username = 'aimar2' AND is_synthetic = false) THEN
    RAISE EXCEPTION 'Cannot roll back admin to aimar2 because aimar2 is a non-synthetic account';
  END IF;

  IF EXISTS (SELECT 1 FROM users WHERE username = 'kasir' AND is_synthetic = true)
     AND NOT EXISTS (SELECT 1 FROM users WHERE username = 'aimar3') THEN
    UPDATE users
    SET username = 'aimar3',
        name = 'Kasir Demo [SINTETIS]',
        updated_at = now()
    WHERE username = 'kasir' AND is_synthetic = true;
  ELSIF EXISTS (SELECT 1 FROM users WHERE username = 'kasir' AND is_synthetic = true)
        AND EXISTS (SELECT 1 FROM users WHERE username = 'aimar3' AND is_synthetic = false) THEN
    RAISE EXCEPTION 'Cannot roll back kasir to aimar3 because aimar3 is a non-synthetic account';
  END IF;
END
$$;
