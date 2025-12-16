const bcrypt = require('bcryptjs');

const password = 'admin123';

bcrypt.hash(password, 10, (err, hash) => {
    if (err) {
        console.error('Error:', err);
        return;
    }
    
    console.log('\n=================================');
    console.log('Password: ' + password);
    console.log('Hash: ' + hash);
    console.log('=================================\n');
    console.log('Copy the hash above and run this in MySQL:\n');
    console.log(`UPDATE users SET password = '${hash}' WHERE username = 'admin';`);
    console.log('\n');
});
