using DriveRent.Application.Interfaces;
using DriveRent.Domain.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DriveRent.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CustomersController : ControllerBase
{
    private readonly IApplicationDbContext _context;

    public CustomersController(IApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var customers = await _context.Customers.ToListAsync();
        return Ok(customers);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var customer = await _context.Customers.FirstOrDefaultAsync(c => c.Id == id);
        if (customer == null) return NotFound(new { message = "Không tìm thấy khách hàng" });
        return Ok(customer);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Customer customer)
    {
        if (string.IsNullOrWhiteSpace(customer.Id))
        {
            customer.Id = $"CUST-{DateTime.UtcNow.Ticks % 10000:D4}";
        }

        var existing = await _context.Customers.AnyAsync(c => c.Id == customer.Id);
        if (existing)
        {
            return Conflict(new { message = "Mã khách hàng đã tồn tại" });
        }

        _context.Customers.Add(customer);
        await _context.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = customer.Id }, customer);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] Customer updated)
    {
        var customer = await _context.Customers.FirstOrDefaultAsync(c => c.Id == id);
        if (customer == null) return NotFound(new { message = "Không tìm thấy khách hàng" });

        customer.FullName = updated.FullName;
        customer.Phone = updated.Phone;
        customer.IdentityNumber = updated.IdentityNumber;
        customer.DriverLicense = updated.DriverLicense;
        customer.Address = updated.Address;
        customer.City = updated.City;
        customer.Notes = updated.Notes;
        customer.Rating = updated.Rating;
        customer.RentalCount = updated.RentalCount;

        await _context.SaveChangesAsync();
        return Ok(customer);
    }
}
