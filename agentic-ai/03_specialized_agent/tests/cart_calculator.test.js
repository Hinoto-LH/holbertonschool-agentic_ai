const { calculateTotal } = require('../src/cart_calculator');

describe('calculateTotal', () => {
    describe('invalid or empty cart', () => {
        it('should_return_zero_when_cart_is_empty', () => {
            // Arrange
            const items = [];

            // Act
            const total = calculateTotal(items);

            // Assert
            expect(total).toBe(0);
        });

        it('should_return_zero_when_items_is_undefined', () => {
            // Arrange
            const items = undefined;

            // Act
            const total = calculateTotal(items);

            // Assert
            expect(total).toBe(0);
        });

        it('should_return_zero_when_items_is_null', () => {
            // Arrange
            const items = null;

            // Act
            const total = calculateTotal(items);

            // Assert
            expect(total).toBe(0);
        });

        it('should_return_zero_when_items_is_an_object_instead_of_an_array', () => {
            // Arrange
            const items = { price: 10, quantity: 2 };

            // Act
            const total = calculateTotal(items);

            // Assert
            expect(total).toBe(0);
        });

        it('should_return_zero_when_items_is_a_string', () => {
            // Arrange
            const items = 'not a cart';

            // Act
            const total = calculateTotal(items);

            // Assert
            expect(total).toBe(0);
        });

        it('should_throw_type_error_when_cart_contains_a_null_item', () => {
            // Arrange
            const items = [{ price: 10, quantity: 1 }, null];

            // Act
            const act = () => calculateTotal(items);

            // Assert
            expect(act).toThrow(TypeError);
        });
    });

    describe('subtotal and default tax', () => {
        it('should_apply_default_20_percent_tax_when_tax_rate_is_omitted', () => {
            // Arrange
            const items = [{ price: 10, quantity: 2 }];

            // Act
            const total = calculateTotal(items);

            // Assert
            expect(total).toBe(24);
        });

        it('should_sum_all_items_when_cart_has_several_items', () => {
            // Arrange
            const items = [
                { price: 10, quantity: 2 },
                { price: 5, quantity: 3 },
            ];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(35);
        });

        it('should_return_subtotal_when_tax_rate_is_zero', () => {
            // Arrange
            const items = [{ price: 10, quantity: 2 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(20);
        });

        it('should_apply_custom_tax_when_tax_rate_is_provided', () => {
            // Arrange
            const items = [{ price: 100, quantity: 1 }];

            // Act
            const total = calculateTotal(items, 0.055);

            // Assert
            expect(total).toBe(105.5);
        });
    });

    describe('price edge cases', () => {
        it('should_count_item_as_free_when_price_is_missing', () => {
            // Arrange
            const items = [{ quantity: 3 }, { price: 10, quantity: 1 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(10);
        });

        it('should_count_item_as_free_when_price_is_negative', () => {
            // Arrange
            const items = [{ price: -50, quantity: 1 }, { price: 10, quantity: 1 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(10);
        });

        it('should_count_item_as_free_when_price_is_nan', () => {
            // Arrange
            const items = [{ price: NaN, quantity: 2 }, { price: 10, quantity: 1 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(10);
        });
    });

    describe('quantity edge cases', () => {
        it('should_use_quantity_of_one_when_quantity_is_missing', () => {
            // Arrange
            const items = [{ price: 10 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(10);
        });

        it('should_ignore_item_when_quantity_is_negative', () => {
            // Arrange
            const items = [{ price: 10, quantity: -2 }, { price: 5, quantity: 1 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(5);
        });

        // Comportement legacy actuel : `0 || 1` transforme une quantité 0 en 1.
        // Ce test documente l'existant, voir le résumé QA.
        it('should_count_one_unit_when_quantity_is_zero', () => {
            // Arrange
            const items = [{ price: 10, quantity: 0 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(10);
        });
    });

    describe('discount', () => {
        it('should_subtract_discount_before_tax_when_discount_is_provided', () => {
            // Arrange
            const items = [{ price: 10, quantity: 2 }];

            // Act
            const total = calculateTotal(items, 0.2, 5);

            // Assert
            expect(total).toBe(18);
        });

        it('should_return_zero_when_discount_equals_subtotal', () => {
            // Arrange
            const items = [{ price: 10, quantity: 2 }];

            // Act
            const total = calculateTotal(items, 0.2, 20);

            // Assert
            expect(total).toBe(0);
        });

        it('should_return_zero_when_discount_exceeds_subtotal', () => {
            // Arrange
            const items = [{ price: 10, quantity: 2 }];

            // Act
            const total = calculateTotal(items, 0.2, 100);

            // Assert
            expect(total).toBe(0);
        });

        it('should_apply_discount_once_when_cart_has_several_items', () => {
            // Arrange
            const items = [
                { price: 10, quantity: 1 },
                { price: 20, quantity: 1 },
            ];

            // Act
            const total = calculateTotal(items, 0, 5);

            // Assert
            expect(total).toBe(25);
        });

        // Comportement legacy actuel : aucune validation du signe de la réduction.
        // Ce test documente l'existant, voir le résumé QA.
        it('should_increase_total_when_discount_is_negative', () => {
            // Arrange
            const items = [{ price: 10, quantity: 2 }];

            // Act
            const total = calculateTotal(items, 0, -5);

            // Assert
            expect(total).toBe(25);
        });
    });

    describe('rounding', () => {
        it('should_round_to_two_decimals_when_tax_produces_more_decimals', () => {
            // Arrange
            const items = [{ price: 9.99, quantity: 3 }];

            // Act
            const total = calculateTotal(items, 0.2);

            // Assert
            expect(total).toBe(35.96);
        });

        it('should_hide_floating_point_error_when_adding_decimal_prices', () => {
            // Arrange
            const items = [{ price: 0.1, quantity: 1 }, { price: 0.2, quantity: 1 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(0.3);
        });

        it('should_round_half_up_when_third_decimal_is_five', () => {
            // Arrange
            const items = [{ price: 1.125, quantity: 1 }];

            // Act
            const total = calculateTotal(items, 0);

            // Assert
            expect(total).toBe(1.13);
        });
    });
});
