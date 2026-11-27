<?php
/**
 * DriveRent Theme Functions & Definitions
 *
 * @package DriveRent
 * @version 2.6
 */

function driverent_setup() {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('html5', array(
        'search-form',
        'comment-form',
        'comment-list',
        'gallery',
        'caption',
        'style',
        'script'
    ));
}
add_action('after_setup_theme', 'driverent_setup');

// Danh sách slug định dạng postname của ứng dụng Nha Trang Car
function driverent_spa_slugs() {
    return array(
        'xe-cho-thue',
        'quy-dinh-thue-xe',
        'huong-dan-thue-xe',
        'tra-cuu-dat-xe',
        'lien-he',
        'gioi-thieu'
    );
}

// Đăng ký Rewrite Rules để WordPress nhận diện đúng URL dạng postname (/%postname%/)
function driverent_register_spa_rewrite_rules() {
    $slugs = implode('|', driverent_spa_slugs());
    add_rewrite_rule('^(' . $slugs . ')/?$', 'index.php?driverent_page=$matches[1]', 'top');
}
add_action('init', 'driverent_register_spa_rewrite_rules');

function driverent_register_query_vars($vars) {
    $vars[] = 'driverent_page';
    return $vars;
}
add_filter('query_vars', 'driverent_register_query_vars');

// Đảm bảo trả HTTP 200 OK và render index.php khi truy cập trực tiếp đường dẫn postname
function driverent_handle_spa_template($template) {
    $spa_page = get_query_var('driverent_page');
    if (!empty($spa_page)) {
        status_header(200);
        return get_template_directory() . '/index.php';
    }

    // Fallback: nếu permalink đã bật nhưng rule chưa flush kịp, kiểm tra trực tiếp request path
    if (is_404()) {
        $req_uri = isset($_SERVER['REQUEST_URI']) ? wp_parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) : '';
        $base_path = wp_parse_url(home_url('/'), PHP_URL_PATH);
        $rel_path = trim(preg_replace('#^' . preg_quote(trailingslashit($base_path ?: '/'), '#') . '#', '', trailingslashit($req_uri)), '/');
        if (in_array($rel_path, driverent_spa_slugs(), true)) {
            global $wp_query;
            $wp_query->is_404 = false;
            status_header(200);
            return get_template_directory() . '/index.php';
        }
    }

    return $template;
}
add_filter('template_include', 'driverent_handle_spa_template', 99);

// Tự động đặt cấu trúc Permalink thành /%postname%/ và flush rewrite rules 1 lần khi kích hoạt / nâng cấp theme
function driverent_enable_postname_permalinks() {
    global $wp_rewrite;
    if (get_option('permalink_structure') !== '/%postname%/') {
        update_option('permalink_structure', '/%postname%/');
        $wp_rewrite->set_permalink_structure('/%postname%/');
    }
    driverent_register_spa_rewrite_rules();
    flush_rewrite_rules(false);
    update_option('driverent_rewrite_version', '2.6');
}
add_action('after_switch_theme', 'driverent_enable_postname_permalinks');

function driverent_maybe_flush_rewrites() {
    if (get_option('driverent_rewrite_version') !== '2.6') {
        driverent_enable_postname_permalinks();
    }
}
add_action('init', 'driverent_maybe_flush_rewrites', 20);

// Đảm bảo WordPress load module script chính xác
function driverent_script_type_attribute($tag, $handle, $src) {
    if (strpos($src, 'index-') !== false && strpos($src, '.js') !== false) {
        $tag = '<script type="module" crossorigin src="' . esc_url($src) . '"></script>';
    }
    return $tag;
}
add_filter('script_loader_tag', 'driverent_script_type_attribute', 10, 3);
